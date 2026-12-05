import fs from 'node:fs'
import { parse } from 'csv-parse'
import { RandomForestClassifier } from 'ml-random-forest'
import { extractFeatures, FEATURE_NAMES } from './features.js'
import { parseUrl } from '../utils/urlParser.js'
import { splitHostname } from '../utils/domain.js'

const DATA_FILE = 'data/urls.csv'
const MODEL_FILE = 'server/ml/model.json'
const TRAIN_PER_CLASS = 15000
const TEST_PER_CLASS = 5000
const SEED = 42

function getArg(name) {
  const hit = process.argv.find((arg) => arg.startsWith(`--${name}=`))
  return hit ? hit.split('=')[1] : null
}

const phishingLabel = getArg('phishing-label')
if (phishingLabel !== '0' && phishingLabel !== '1') {
  console.error('Usage: node server/ml/train.js --phishing-label=0|1 [--drop=isHttps,hasPort]')
  process.exit(1)
}

const dropNames = (getArg('drop') || '').split(',').filter(Boolean)
for (const name of dropNames) {
  if (!FEATURE_NAMES.includes(name)) {
    console.error(`Unknown feature to drop: ${name}`)
    process.exit(1)
  }
}
const keptIndexes = FEATURE_NAMES.map((name, index) => index).filter(
  (index) => !dropNames.includes(FEATURE_NAMES[index]),
)
const keptNames = keptIndexes.map((index) => FEATURE_NAMES[index])

// Small seeded random generator so results are repeatable.
function makeRandom(seed) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const random = makeRandom(SEED)

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}

function hashText(text) {
  let hash = 5381
  for (let i = 0; i < text.length; i += 1) hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0
  return Math.abs(hash)
}

async function loadData() {
  const train = { phish: [], legit: [] }
  const test = { phish: [], legit: [] }
  const seenUrls = new Set()
  let rows = 0
  let skipped = 0

  const stream = fs.createReadStream(DATA_FILE).pipe(
    parse({
      columns: true,
      relax_quotes: true,
      relax_column_count: true,
      skip_records_with_error: true,
      bom: true,
    }),
  )

  for await (const row of stream) {
    rows += 1
    const rawUrl = String(row.URL || '').trim()
    const label = String(row.label).trim()

    if (!rawUrl || (label !== '0' && label !== '1') || seenUrls.has(rawUrl)) {
      skipped += 1
      continue
    }
    seenUrls.add(rawUrl)

    const parsed = parseUrl(rawUrl)
    const features = parsed.error ? null : extractFeatures(rawUrl)
    if (!features) {
      skipped += 1
      continue
    }

    // Split by domain so one site never appears in both train and test.
    const domain = parsed.isIp ? parsed.hostname : splitHostname(parsed.labels).registrable
    const bucket = hashText(domain) % 5 === 0 ? test : train
    const isPhishing = label === phishingLabel
    bucket[isPhishing ? 'phish' : 'legit'].push(keptIndexes.map((index) => features[index]))
  }

  return { train, test, rows, skipped }
}

function buildSet(groups, perClass) {
  const phish = shuffle(groups.phish).slice(0, perClass)
  const legit = shuffle(groups.legit).slice(0, perClass)
  const size = Math.min(phish.length, legit.length)
  const x = []
  const y = []
  for (let i = 0; i < size; i += 1) {
    x.push(phish[i], legit[i])
    y.push(1, 0)
  }
  return { x, y }
}

function evaluate(truth, predicted) {
  let tp = 0
  let tn = 0
  let fp = 0
  let fn = 0
  for (let i = 0; i < truth.length; i += 1) {
    if (truth[i] === 1 && predicted[i] === 1) tp += 1
    else if (truth[i] === 0 && predicted[i] === 0) tn += 1
    else if (truth[i] === 0 && predicted[i] === 1) fp += 1
    else fn += 1
  }
  const accuracy = (tp + tn) / truth.length
  const precision = tp + fp ? tp / (tp + fp) : 0
  const recall = tp + fn ? tp / (tp + fn) : 0
  const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0
  return { tp, tn, fp, fn, accuracy, precision, recall, f1 }
}

console.log('Reading dataset (this can take a minute)...')
const { train, test, rows, skipped } = await loadData()
console.log(`Rows read: ${rows}, skipped: ${skipped}`)
console.log(`Train pool: phishing ${train.phish.length}, legitimate ${train.legit.length}`)
console.log(`Test pool:  phishing ${test.phish.length}, legitimate ${test.legit.length}`)

const trainSet = buildSet(train, TRAIN_PER_CLASS)
const testSet = buildSet(test, TEST_PER_CLASS)
console.log(`Training on ${trainSet.x.length} URLs, testing on ${testSet.x.length} URLs`)
if (dropNames.length) console.log(`Dropped features: ${dropNames.join(', ')}`)

const forest = new RandomForestClassifier({
  seed: SEED,
  maxFeatures: 0.7,
  replacement: true,
  nEstimators: 40,
  treeOptions: { maxDepth: 12, minNumSamples: 5 },
})

console.log('Training Random Forest...')
const started = Date.now()
forest.train(trainSet.x, trainSet.y)
console.log(`Trained in ${((Date.now() - started) / 1000).toFixed(1)}s`)

const metrics = evaluate(testSet.y, forest.predict(testSet.x))
const pct = (value) => `${(value * 100).toFixed(2)}%`

console.log('\n=== Results on the held-out test set ===')
console.log(`Accuracy:  ${pct(metrics.accuracy)}`)
console.log(`Precision: ${pct(metrics.precision)} (of URLs flagged phishing, how many really were)`)
console.log(`Recall:    ${pct(metrics.recall)} (of real phishing URLs, how many were caught)`)
console.log(`F1 score:  ${pct(metrics.f1)}`)
console.log('Confusion matrix (rows = truth, columns = prediction):')
console.log(`                  predicted legit   predicted phishing`)
console.log(`  truly legit     ${String(metrics.tn).padStart(15)}   ${String(metrics.fp).padStart(18)}`)
console.log(`  truly phishing  ${String(metrics.fn).padStart(15)}   ${String(metrics.tp).padStart(18)}`)

fs.writeFileSync(
  MODEL_FILE,
  JSON.stringify({
    meta: {
      trainedAt: new Date().toISOString(),
      dataset: 'PhiUSIIL Phishing URL Dataset (UCI), URL text only',
      featureNames: keptNames,
      droppedFeatures: dropNames,
      trainSize: trainSet.x.length,
      testSize: testSet.x.length,
      metrics,
    },
    forest: forest.toJSON(),
  }),
)
console.log(`\nModel saved to ${MODEL_FILE}`)

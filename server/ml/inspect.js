import fs from 'node:fs'
import { parse } from 'csv-parse'

const counts = {}
const samples = {}

const stream = fs.createReadStream('data/urls.csv').pipe(
  parse({
    columns: true,
    relax_quotes: true,
    relax_column_count: true,
    skip_records_with_error: true,
    bom: true,
  }),
)

for await (const row of stream) {
  const label = String(row.label).trim()
  counts[label] = (counts[label] || 0) + 1
  samples[label] = samples[label] || []
  if (samples[label].length < 6) samples[label].push(row.URL)
}

console.log('label counts:', counts)
for (const [label, urls] of Object.entries(samples)) {
  console.log(`label ${label}:`)
  urls.forEach((url) => console.log('  ', url))
}

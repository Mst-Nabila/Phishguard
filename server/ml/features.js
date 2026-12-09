import { parseUrl } from '../utils/urlParser.js'
import { splitHostname } from '../utils/domain.js'

const KEYWORDS = [
  'login', 'signin', 'verify', 'account', 'update', 'secure', 'password',
  'confirm', 'banking', 'wallet', 'suspend', 'unlock', 'billing', 'invoice',
]

const SUSPICIOUS_TLDS = new Set([
  'zip', 'mov', 'tk', 'ml', 'ga', 'cf', 'gq', 'xyz', 'top', 'click',
  'work', 'support', 'country', 'kim', 'loan', 'men', 'review',
])

// Names of the numbers, in the same order as extractFeatures() returns them.
export const FEATURE_NAMES = [
  'urlLength', 'hostLength', 'pathLength', 'queryLength', 'dotCount',
  'hyphenCountHost', 'digitRatio', 'hasAt', 'isIp', 'subdomainCount',
  'isHttps', 'hasPort', 'hasPunycode', 'suspiciousTld', 'keywordCount',
  'hostEntropy', 'pathDepth', 'specialCharCount', 'hasCredentials', 'tldLength',
]

function entropy(text) {
  if (!text) return 0
  const counts = {}
  for (const char of text) counts[char] = (counts[char] || 0) + 1
  let total = 0
  for (const count of Object.values(counts)) {
    const p = count / text.length
    total -= p * Math.log2(p)
  }
  return total
}

// Turns a URL string into an array of numbers. Reads only the text of the
// URL and never makes a network request. Returns null if the URL is invalid.
export function extractFeatures(input) {
  const url = parseUrl(input)
  if (url.error) return null

  const parts = splitHostname(url.labels)
  const full = url.href
  const lowered = full.toLowerCase()
  const tld = url.labels[url.labels.length - 1] || ''
  const digits = (full.match(/\d/g) || []).length

  return [
    full.length,
    url.hostname.length,
    url.pathname.length,
    url.search.length,
    (url.hostname.match(/\./g) || []).length,
    (url.hostname.match(/-/g) || []).length,
    digits / full.length,
    full.includes('@') ? 1 : 0,
    url.isIp ? 1 : 0,
    url.isIp ? 0 : parts.subdomains.length,
    url.protocol === 'https' ? 1 : 0,
    url.port ? 1 : 0,
    url.labels.some((label) => label.startsWith('xn--')) ? 1 : 0,
    SUSPICIOUS_TLDS.has(tld) ? 1 : 0,
    KEYWORDS.filter((word) => lowered.includes(word)).length,
    entropy(url.hostname),
    url.pathname.split('/').filter(Boolean).length,
    (full.match(/[%?=&_~]/g) || []).length,
    url.hasCredentials ? 1 : 0,
    tld.length,
  ]
}

import { config } from '../config.js'

const BASE_URL = 'https://www.virustotal.com/api/v3/urls/'

// A single engine flagging a URL is often a false positive,
// so we only report "malicious" when at least this many engines agree.
const MIN_MALICIOUS_ENGINES = 2

// Asks VirusTotal what it already knows about a URL.
// This is a lookup only: the URL is never submitted for a new scan
// and PhishGuard never opens it.
// It never throws: failures are returned as status "error" or "timeout".
export async function checkVirusTotal(url) {
  const base = { id: 'virusTotal', name: 'VirusTotal' }

  if (!config.keys.virusTotal) {
    return { ...base, status: 'not_configured', detail: 'No API key configured.' }
  }

  // VirusTotal identifies a URL by its base64 text with no "=" padding.
  const urlId = Buffer.from(url).toString('base64url')

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), config.providerTimeoutMs)

  try {
    const response = await fetch(`${BASE_URL}${urlId}`, {
      method: 'GET',
      headers: { 'x-apikey': config.keys.virusTotal },
      signal: controller.signal,
    })

    if (response.status === 401 || response.status === 403) {
      return {
        ...base,
        status: 'error',
        detail: 'VirusTotal rejected the API key. Check VIRUSTOTAL_API_KEY in .env.',
      }
    }
    if (response.status === 429) {
      return {
        ...base,
        status: 'error',
        detail: 'VirusTotal request limit reached. Please try again in a minute.',
      }
    }
    if (response.status === 404) {
      return {
        ...base,
        status: 'clean',
        detail: 'VirusTotal has no record of this URL. That does not prove it is safe.',
      }
    }
    if (!response.ok) {
      return {
        ...base,
        status: 'error',
        detail: `VirusTotal returned an error (HTTP ${response.status}).`,
      }
    }

    const data = await response.json()
    const stats = data?.data?.attributes?.last_analysis_stats

    if (!stats || typeof stats !== 'object') {
      return {
        ...base,
        status: 'error',
        detail: 'VirusTotal sent an unexpected response.',
      }
    }

    const malicious = Number(stats.malicious) || 0
    const suspicious = Number(stats.suspicious) || 0
    const total = Object.values(stats).reduce((sum, value) => sum + (Number(value) || 0), 0)

    if (total === 0) {
      return {
        ...base,
        status: 'clean',
        detail: 'VirusTotal has no completed analysis for this URL yet.',
      }
    }

    if (malicious >= MIN_MALICIOUS_ENGINES) {
      return {
        ...base,
        status: 'malicious',
        detail: `${malicious} of ${total} security engines flagged this URL as malicious.`,
      }
    }

    const flagged = malicious + suspicious
    const extra =
      flagged > 0
        ? ` ${flagged} engine${flagged > 1 ? 's' : ''} raised a warning, which is below the threshold of ${MIN_MALICIOUS_ENGINES}.`
        : ''
    return {
      ...base,
      status: 'clean',
      detail: `No clear detections from ${total} security engines.${extra} That does not prove it is safe.`,
    }
  } catch (error) {
    if (error?.name === 'AbortError') {
      return { ...base, status: 'timeout', detail: 'VirusTotal did not answer in time.' }
    }
    return { ...base, status: 'error', detail: 'Could not reach VirusTotal.' }
  } finally {
    clearTimeout(timer)
  }
}
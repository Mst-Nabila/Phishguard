import { config } from '../config.js'

const ENDPOINT = 'https://safebrowsing.googleapis.com/v4/threatMatches:find'

// Plain-English names for Google's threat types.
const THREAT_LABELS = {
  MALWARE: 'malware',
  SOCIAL_ENGINEERING: 'phishing / social engineering',
  UNWANTED_SOFTWARE: 'unwanted software',
  POTENTIALLY_HARMFUL_APPLICATION: 'a potentially harmful application',
}

// Asks Google Safe Browsing whether a URL is on one of its threat lists.
// This only sends the URL text. PhishGuard never opens the URL.
// It never throws: failures are returned as status "error" or "timeout".
// NOTE: the API key is part of the request address, so the address is
// never included in any message returned from this function.
export async function checkSafeBrowsing(url) {
  const base = { id: 'googleSafeBrowsing', name: 'Google Safe Browsing' }

  if (!config.keys.googleSafeBrowsing) {
    return { ...base, status: 'not_configured', detail: 'No API key configured.' }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), config.providerTimeoutMs)

  try {
    const response = await fetch(
      `${ENDPOINT}?key=${encodeURIComponent(config.keys.googleSafeBrowsing)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client: { clientId: 'phishguard', clientVersion: '1.0.0' },
          threatInfo: {
            threatTypes: Object.keys(THREAT_LABELS),
            platformTypes: ['ANY_PLATFORM'],
            threatEntryTypes: ['URL'],
            threatEntries: [{ url }],
          },
        }),
        signal: controller.signal,
      },
    )

    if (response.status === 400) {
      return {
        ...base,
        status: 'error',
        detail: 'Google Safe Browsing could not process this request.',
      }
    }
    if (response.status === 401 || response.status === 403) {
      return {
        ...base,
        status: 'error',
        detail:
          'Google rejected the API key. Check GOOGLE_SAFE_BROWSING_API_KEY in .env and that the Safe Browsing API is enabled.',
      }
    }
    if (response.status === 429) {
      return {
        ...base,
        status: 'error',
        detail: 'Google Safe Browsing request limit reached. Please try again later.',
      }
    }
    if (!response.ok) {
      return {
        ...base,
        status: 'error',
        detail: `Google Safe Browsing returned an error (HTTP ${response.status}).`,
      }
    }

    const data = await response.json()
    const matches = Array.isArray(data?.matches) ? data.matches : []

    // An empty answer means the URL is not on any list.
    if (matches.length === 0) {
      return {
        ...base,
        status: 'clean',
        detail: 'This URL is not on a Google Safe Browsing list. That does not prove it is safe.',
      }
    }

    const found = [
      ...new Set(matches.map((match) => THREAT_LABELS[match?.threatType] || 'a known threat')),
    ]
    return {
      ...base,
      status: 'malicious',
      detail: `Google Safe Browsing lists this URL as: ${found.join(', ')}.`,
    }
  } catch (error) {
    if (error?.name === 'AbortError') {
      return {
        ...base,
        status: 'timeout',
        detail: 'Google Safe Browsing did not answer in time.',
      }
    }
    return { ...base, status: 'error', detail: 'Could not reach Google Safe Browsing.' }
  } finally {
    clearTimeout(timer)
  }
}
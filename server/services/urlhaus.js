import { config } from '../config.js'

const ENDPOINT = 'https://urlhaus-api.abuse.ch/v1/url/'

// Asks URLhaus whether an exact URL is in its malware database.
// This only sends the URL text. PhishGuard never opens the URL.
// It never throws: failures are returned as a result with status "error" or "timeout".
export async function checkUrlhaus(url) {
  const base = { id: 'urlhaus', name: 'URLhaus' }

  if (!config.keys.urlhaus) {
    return { ...base, status: 'not_configured', detail: 'No API key configured.' }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), config.providerTimeoutMs)

  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Auth-Key': config.keys.urlhaus,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ url }).toString(),
      signal: controller.signal,
    })

    if (response.status === 401 || response.status === 403) {
      return {
        ...base,
        status: 'error',
        detail: 'URLhaus rejected the API key. Check URLHAUS_AUTH_KEY in .env.',
      }
    }
    if (!response.ok) {
      return {
        ...base,
        status: 'error',
        detail: `URLhaus returned an error (HTTP ${response.status}).`,
      }
    }

    const data = await response.json()

    if (data.query_status === 'ok') {
      const threat = typeof data.threat === 'string' ? ` Threat type: ${data.threat}.` : ''
      return {
        ...base,
        status: 'malicious',
        detail: `This URL is listed in the URLhaus malware database.${threat}`,
      }
    }

    if (data.query_status === 'no_results') {
      return {
        ...base,
        status: 'clean',
        detail: 'This exact URL is not listed in URLhaus. That does not prove it is safe.',
      }
    }

    return {
      ...base,
      status: 'error',
      detail: 'URLhaus could not process this URL.',
    }
  } catch (error) {
    if (error?.name === 'AbortError') {
      return { ...base, status: 'timeout', detail: 'URLhaus did not answer in time.' }
    }
    return { ...base, status: 'error', detail: 'Could not reach URLhaus.' }
  } finally {
    clearTimeout(timer)
  }
}
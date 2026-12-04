import { Loader2, CheckCircle2, WifiOff, RefreshCw } from 'lucide-react'
import { useApiStatus } from '../hooks/useApiStatus'
import './ApiStatus.css'

export default function ApiStatus() {
  const { status, providers, recheck } = useApiStatus()

  if (status === 'checking') {
    return (
      <div className="api-status is-checking" role="status">
        <Loader2 size={16} className="api-spin" />
        <span>Checking scan service...</span>
      </div>
    )
  }

  if (status === 'offline') {
    return (
      <div className="api-status is-offline" role="alert">
        <WifiOff size={16} />
        <span>Scan service is unreachable. Start the backend, then recheck.</span>
        <button type="button" className="api-status-btn" onClick={recheck}>
          <RefreshCw size={14} /> Recheck
        </button>
      </div>
    )
  }

  const total = providers ? Object.keys(providers).length : 0
  const active = providers ? Object.values(providers).filter(Boolean).length : 0

  return (
    <div className="api-status is-online" role="status">
      <CheckCircle2 size={16} />
      <span>
        Scan service online. Threat intelligence: {active} of {total} providers configured.
      </span>
    </div>
  )
}

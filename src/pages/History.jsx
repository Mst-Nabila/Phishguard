import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { History as HistoryIcon, Search, Trash2, ScanSearch, Eye } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import { loadHistory, clearHistory } from '../utils/history'
import './History.css'

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'low', label: 'Low Risk' },
  { value: 'suspicious', label: 'Suspicious' },
  { value: 'high', label: 'High Risk' },
]

function levelOf(score) {
  const value = Number(score)
  if (value >= 70) return 'high'
  if (value >= 30) return 'suspicious'
  return 'low'
}

const LABELS = { low: 'Low Risk', suspicious: 'Suspicious', high: 'High Risk' }

function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleString()
}

export default function History() {
  const [items, setItems] = useState(() => loadHistory())
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [confirming, setConfirming] = useState(false)

  const visible = useMemo(() => {
    const text = query.trim().toLowerCase()
    return items.filter((item) => {
      const url = String(item.submittedUrl || item.normalizedUrl || '').toLowerCase()
      const matchesText = !text || url.includes(text)
      const matchesLevel = filter === 'all' || levelOf(item.score) === filter
      return matchesText && matchesLevel
    })
  }, [items, query, filter])

  function handleClear() {
    clearHistory()
    setItems([])
    setConfirming(false)
  }

  return (
    <div className="page container">
      <PageHeader
        eyebrow="History"
        title="Scan History"
        description="Your scans are saved in this browser only. Nothing is uploaded."
      />

      {items.length === 0 ? (
        <div className="glass placeholder">
          <HistoryIcon size={40} />
          <h3>No scans yet</h3>
          <p className="muted">Scan a URL and it will appear here.</p>
          <Link to="/scanner" className="btn btn-primary">
            <ScanSearch size={18} /> Scan a URL
          </Link>
        </div>
      ) : (
        <>
          <div className="history-tools">
            <label className="history-search">
              <Search size={18} aria-hidden="true" />
              <input
                type="search"
                className="history-search-input"
                placeholder="Search by URL"
                aria-label="Search scan history"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>

            <div className="history-filters" role="group" aria-label="Filter by risk">
              {FILTERS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`filter-btn ${filter === option.value ? 'active' : ''}`}
                  aria-pressed={filter === option.value}
                  onClick={() => setFilter(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {confirming ? (
              <div className="history-confirm" role="alert">
                <span>Delete all {items.length} scans?</span>
                <button type="button" className="btn btn-danger" onClick={handleClear}>
                  Yes, clear
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setConfirming(false)}>
                  Cancel
                </button>
              </div>
            ) : (
              <button type="button" className="btn btn-ghost" onClick={() => setConfirming(true)}>
                <Trash2 size={16} /> Clear history
              </button>
            )}
          </div>

          <p className="muted history-count">
            Showing {visible.length} of {items.length} scans
          </p>

          {visible.length === 0 ? (
            <div className="glass placeholder">
              <Search size={40} />
              <h3>No matching scans</h3>
              <p className="muted">Try a different search or filter.</p>
            </div>
          ) : (
            <ul className="history-list">
              {visible.map((item) => {
                const level = levelOf(item.score)
                return (
                  <li key={item.id} className={`glass history-item level-${level}`}>
                    <div className="history-main">
                      <span className="history-url mono">
                        {item.submittedUrl || item.normalizedUrl}
                      </span>
                      <span className="muted history-date">{formatDate(item.scannedAt)}</span>
                    </div>
                    <span className="history-score">{Number(item.score) || 0}</span>
                    <span className="history-badge">{LABELS[level]}</span>
                    <Link to={`/result/${item.id}`} className="btn btn-ghost history-view">
                      <Eye size={16} /> View
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </div>
  )
}

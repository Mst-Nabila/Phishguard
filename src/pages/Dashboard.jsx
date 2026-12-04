import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { LayoutDashboard, ScanSearch, Eye } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import { loadHistory, summarizeHistory } from '../utils/history'
import './Dashboard.css'

function levelOf(score) {
  const value = Number(score)
  if (value >= 70) return 'high'
  if (value >= 30) return 'suspicious'
  return 'low'
}

export default function Dashboard() {
  const history = useMemo(() => loadHistory(), [])
  const stats = useMemo(() => summarizeHistory(history), [history])

  const average = history.length
    ? Math.round(history.reduce((sum, item) => sum + (Number(item.score) || 0), 0) / history.length)
    : 0

  const cards = [
    { label: 'Total scanned', value: stats.total, tone: 'blue' },
    { label: 'Low risk', value: stats.low, tone: 'green' },
    { label: 'Suspicious', value: stats.suspicious, tone: 'amber' },
    { label: 'High risk', value: stats.high, tone: 'red' },
  ]

  const bars = [
    { label: 'Low Risk', value: stats.low, tone: 'green' },
    { label: 'Suspicious', value: stats.suspicious, tone: 'amber' },
    { label: 'High Risk', value: stats.high, tone: 'red' },
  ]

  const recent = history.slice(0, 5)

  return (
    <div className="page container">
      <PageHeader
        eyebrow="Dashboard"
        title="Security Dashboard"
        description="Statistics calculated from the scans saved in this browser."
      />

      {history.length === 0 ? (
        <div className="glass placeholder">
          <LayoutDashboard size={40} />
          <h3>No data yet</h3>
          <p className="muted">Scan a URL and your statistics will appear here.</p>
          <Link to="/scanner" className="btn btn-primary">
            <ScanSearch size={18} /> Scan a URL
          </Link>
        </div>
      ) : (
        <>
          <div className="grid-4">
            {cards.map((item) => (
              <div key={item.label} className={`glass stat tone-${item.tone}`}>
                <span className="stat-value">{item.value}</span>
                <span className="stat-label">{item.label}</span>
              </div>
            ))}
          </div>

          <div className="dash-grid">
            <section className="glass">
              <h2 className="dash-title">Risk distribution</h2>
              <ul className="dist">
                {bars.map((bar) => {
                  const percent = stats.total ? Math.round((bar.value / stats.total) * 100) : 0
                  return (
                    <li key={bar.label}>
                      <div className="dist-top">
                        <span>{bar.label}</span>
                        <span className="muted">
                          {bar.value} ({percent}%)
                        </span>
                      </div>
                      <div className="dist-track">
                        <div className={`dist-fill tone-${bar.tone}`} style={{ width: `${percent}%` }} />
                      </div>
                    </li>
                  )
                })}
              </ul>
              <p className="muted dash-note">Average risk score: {average} / 100</p>
            </section>

            <section className="glass">
              <h2 className="dash-title">Recent activity</h2>
              <ul className="recent">
                {recent.map((item) => (
                  <li key={item.id} className={`recent-item level-${levelOf(item.score)}`}>
                    <span className="mono recent-url">{item.submittedUrl || item.normalizedUrl}</span>
                    <strong>{Number(item.score) || 0}</strong>
                    <Link to={`/result/${item.id}`} aria-label="View result">
                      <Eye size={16} />
                    </Link>
                  </li>
                ))}
              </ul>
              <Link to="/history" className="btn btn-ghost">
                View all history
              </Link>
            </section>
          </div>
        </>
      )}
    </div>
  )
}

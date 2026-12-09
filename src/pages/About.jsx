import { Link } from 'react-router-dom'
import {
  ShieldCheck,
  Target,
  HelpCircle,
  ChevronDown,
  Database,
  ShieldAlert,
  Code2,
  ScanSearch,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import './About.css'

const faqs = [
  {
    question: 'How does PhishGuard read a link safely?',
    answer:
      'The submitted address is validated and split into protocol, domain, subdomains, path and length. The link is never opened, so nothing from the suspicious website reaches your device or our server.',
  },
  {
    question: 'What do the heuristic checks look for?',
    answer:
      'Rules look for patterns common in phishing, such as IP-address hostnames, look-alike brand names, many subdomains, unusual ports and sensitive keywords like login or verify. A single weak signal is not treated as proof.',
  },
  {
    question: 'How is the risk score calculated?',
    answer:
      'Each indicator adds points to a 0 to 100 score. 0 to 29 is Low Risk, 30 to 69 is Suspicious and 70 to 100 is High Risk. Every indicator and its points are listed on the result page.',
  },
  {
    question: 'What is threat intelligence and is it always used?',
    answer:
      'When the server has them configured, trusted databases are asked whether the URL is already known as malicious. Providers that are not configured are shown as not checked, and an unchecked URL is never called verified safe.',
  },
  {
    question: 'Does a low score mean a website is safe?',
    answer:
      'No. A low score only means no strong indicators were found in the address. New or targeted attacks can look ordinary, so always use your own judgement and type official addresses yourself.',
  },
]

const objectives = [
  'Help people check a link before they click it.',
  'Explain every indicator in plain language instead of giving a bare score.',
  'Keep heuristic analysis and verified threat intelligence clearly separate.',
  'Demonstrate secure, professional full-stack development.',
]

const tech = [
  ['Frontend', 'React, Vite, React Router, Lucide icons, CSS'],
  ['Backend', 'Node.js, Express, REST API'],
  ['Security', 'Input validation, rate limiting, CORS, request timeouts, server-side API keys'],
  ['Threat intelligence', 'Google Safe Browsing, URLhaus, VirusTotal (optional providers)'],
]

export default function About() {
  return (
    <div className="page container">
      <PageHeader
        eyebrow="About"
        title="About PhishGuard"
        description="What PhishGuard is, how detection works and the technology behind it."
      />

      <section className="glass about-block">
        <div className="about-icon"><ShieldCheck size={24} /></div>
        <div>
          <h2>What is PhishGuard?</h2>
          <p className="muted">
            PhishGuard is a web application that analyses URLs for signs of phishing. You paste a
            link, and it returns a risk score, the reasons behind it and a recommended action.
          </p>
        </div>
      </section>

      <section className="glass about-block">
        <div className="about-icon danger"><ShieldAlert size={24} /></div>
        <div>
          <h2>What is phishing?</h2>
          <p className="muted">
            Phishing is a fraud technique where attackers pose as trusted organisations, such as a
            bank or an email provider, to steal passwords, payment details or personal data. It
            usually starts with a deceptive link in an email, message or website.
          </p>
        </div>
      </section>

      <h2 className="about-heading"><HelpCircle size={22} /> Frequently asked questions</h2>
      <div className="faq-list">
        {faqs.map((item, index) => (
          <details key={item.question} className="glass faq-item" open={index === 0}>
            <summary className="faq-question">
              <span>{item.question}</span>
              <ChevronDown size={20} className="faq-chevron" aria-hidden="true" />
            </summary>
            <p className="muted faq-answer">{item.answer}</p>
          </details>
        ))}
      </div>

      <div className="about-grid">
        <section className="glass">
          <h2 className="about-heading small"><Target size={20} /> Project objectives</h2>
          <ul className="about-list">
            {objectives.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </section>

        <section className="glass">
          <h2 className="about-heading small"><Code2 size={20} /> Technology used</h2>
          <dl className="about-tech">
            {tech.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd className="muted">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <div className="about-notice">
        <Database size={20} />
        <p>
          Automated URL analysis cannot guarantee that a website is safe. A low score only means
          no strong indicators were found. Always use your own judgement.
        </p>
      </div>

      <Link to="/scanner" className="btn btn-primary">
        <ScanSearch size={18} /> Try the scanner
      </Link>
    </div>
  )
}

import { useState } from 'react'
import { Mail, Send, CheckCircle2 } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import './About.css'
import './Contact.css'

// Replace with your real email address.
const CONTACT_EMAIL = 'mstnabilabd@gmail.com'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validate(values) {
  const errors = {}
  const name = values.name.trim()
  const email = values.email.trim()
  const message = values.message.trim()

  if (name.length < 2) errors.name = 'Please enter your name (at least 2 characters).'
  if (!EMAIL_PATTERN.test(email)) errors.email = 'Please enter a valid email address.'
  if (message.length < 10) errors.message = 'Your message must be at least 10 characters.'
  if (message.length > 2000) errors.message = 'Your message is too long (maximum 2000 characters).'
  return errors
}

export default function Contact() {
  const [values, setValues] = useState({ name: '', email: '', message: '' })
  const [errors, setErrors] = useState({})
  const [done, setDone] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    if (errors[name]) setErrors((current) => ({ ...current, [name]: '' }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    const subject = encodeURIComponent(`PhishGuard message from ${values.name.trim()}`)
    const body = encodeURIComponent(`${values.message.trim()}\n\nFrom: ${values.name.trim()} (${values.email.trim()})`)
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`
    setDone(true)
  }

  return (
    <div className="page container">
      <PageHeader
        eyebrow="Contact"
        title="Contact Us"
        description="Questions, feedback or reports about PhishGuard."
      />

      <div className="contact-grid">
        <form className="glass contact-form" onSubmit={handleSubmit} noValidate>
          {done && (
            <div className="contact-success" role="status">
              <CheckCircle2 size={18} />
              <span>
                Your email app should have opened with the message ready. Press send there to
                deliver it. Nothing is stored by this website.
              </span>
            </div>
          )}

          <label className="field">
            <span>Name</span>
            <input
              className="input"
              name="name"
              autoComplete="name"
              value={values.name}
              onChange={handleChange}
              aria-invalid={Boolean(errors.name)}
            />
            {errors.name && <small role="alert">{errors.name}</small>}
          </label>

          <label className="field">
            <span>Email</span>
            <input
              className="input"
              name="email"
              type="email"
              autoComplete="email"
              value={values.email}
              onChange={handleChange}
              aria-invalid={Boolean(errors.email)}
            />
            {errors.email && <small role="alert">{errors.email}</small>}
          </label>

          <label className="field">
            <span>Message</span>
            <textarea
              className="input"
              name="message"
              rows={6}
              value={values.message}
              onChange={handleChange}
              aria-invalid={Boolean(errors.message)}
            />
            {errors.message && <small role="alert">{errors.message}</small>}
          </label>

          <button type="submit" className="btn btn-primary">
            <Send size={18} /> Send message
          </button>
        </form>

        <aside className="glass contact-side">
          <span className="about-icon"><Mail size={24} /></span>
          <h2>Get in touch</h2>
          <p className="muted">
            Found a phishing link PhishGuard missed, or a false alarm? Tell us. Please never send
            passwords or private details in your message.
          </p>
        </aside>
      </div>
    </div>
  )
}

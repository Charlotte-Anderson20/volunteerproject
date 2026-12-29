import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  Users,
  UserPlus,
  RefreshCw,
  Mail,
  ShieldCheck
} from 'lucide-react'

export default function ReviewerManagement() {
  const [reviewers, setReviewers] = useState([])
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const loadReviewers = async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, role')
      .eq('role', 'reviewer')
      .order('full_name')

    if (error) {
      setMessage(error.message)
      return
    }

    setReviewers(data || [])
  }

  useEffect(() => {
    loadReviewers()
  }, [])

  const inviteReviewer = async (e) => {
    e.preventDefault()
    setBusy(true)
    setMessage('')

    try {
      const { data, error } =
        await supabase.functions.invoke('invite-reviewer', {
          body: {
            email: email.trim(),
            full_name: name.trim()
          }
        })

      if (error) throw error
      if (data?.error) throw new Error(data.error)

      setMessage('Reviewer invitation sent successfully.')
      setEmail('')
      setName('')

      await loadReviewers()
    } catch (err) {
      setMessage(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page-section">
      <div className="page-heading">
        <div>
          <span className="eyebrow">ADMINISTRATION</span>
          <h1>Reviewer Management</h1>
          <p>
            Invite and manage people responsible
            for verifying volunteer contributions.
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <Users size={22} />
          <h2>{reviewers.length}</h2>
          <p>Registered reviewers</p>
        </div>
      </div>

      <div className="content-card">
        <h2>
          <UserPlus size={19} />
          Invite a reviewer
        </h2>

        <form onSubmit={inviteReviewer}>
          <label className="field">
            Full name
            <input
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Reviewer name"
            />
          </label>

          <label className="field">
            Email address
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="reviewer@example.com"
            />
          </label>

          {message && (
            <div className="auth-message">
              {message}
            </div>
          )}

          <button
            className="button button-primary"
            disabled={busy}
          >
            <Mail size={17} />
            {busy ? 'Sending invitation...' : 'Send invitation'}
          </button>
        </form>
      </div>

      <div className="content-card">
        <h2>
          <ShieldCheck size={19} />
          Registered reviewers
        </h2>

        <button
          className="button button-secondary"
          onClick={loadReviewers}
        >
          <RefreshCw size={16} />
          Refresh
        </button>

        {reviewers.length === 0 ? (
          <p>No reviewers found.</p>
        ) : (
          reviewers.map(reviewer => (
            <div
              className="reviewer-row"
              key={reviewer.id}
            >
              <div>
                <strong>
                  {reviewer.full_name || 'Reviewer'}
                </strong>
                <p>Reviewer account</p>
              </div>

              <span className="status-badge approved">
                Reviewer
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
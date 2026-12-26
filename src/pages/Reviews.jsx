
import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Check,
  MessageSquare,
  Clock3,
  FileText,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  ExternalLink
} from 'lucide-react'

import { supabase } from '../lib/supabase'
import StatusBadge from '../components/StatusBadge'

export default function Reviews({ role }) {
  const [queue, setQueue] = useState([])
  const [feedback, setFeedback] = useState({})
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState(null)
  const [error, setError] = useState('')

  const canReview = role === 'reviewer' || role === 'admin'

  // Load actual pending contributions and volunteer profiles.
  const loadReviews = useCallback(async () => {
    if (!canReview) {
      setLoading(false)
      return
    }

    if (!supabase) {
      setError('Supabase is not configured. Connect your database to load real contributions.')
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')

    try {
      const { data: contributions, error: contributionError } =
        await supabase
          .from('contributions')
          .select(`
            id,
            volunteer_id,
            title,
            organization,
            category,
            date,
            hours,
            description,
            evidence,
            consent,
            status,
            created_at
          `)
          .eq('status', 'pending')
          .order('created_at', { ascending: false })

      if (contributionError) throw contributionError

      const volunteerIds = [
        ...new Set(
          (contributions || [])
            .map(item => item.volunteer_id)
            .filter(Boolean)
        )
      ]

      let profiles = []

      if (volunteerIds.length) {
        const { data, error: profileError } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', volunteerIds)

        if (profileError) throw profileError
        profiles = data || []
      }

      const profileMap = Object.fromEntries(
        profiles.map(profile => [profile.id, profile.full_name])
      )

      const formatted = (contributions || []).map(item => ({
        ...item,
        volunteer_name:
          profileMap[item.volunteer_id] || 'Volunteer',
      }))

      setQueue(formatted)
    } catch (err) {
      console.error('Review queue error:', err)
      setError(err.message || 'Unable to load the review queue.')
    } finally {
      setLoading(false)
    }
  }, [canReview])

  useEffect(() => {
    loadReviews()
  }, [loadReviews])

  // Approve or request changes.
  const decide = async (task, status) => {
    if (!canReview) {
      setNotice('Reviewer permissions are required.')
      return
    }

    if (!supabase) {
      setError('Supabase is not configured.')
      return
    }

    setSavingId(task.id)
    setNotice('')
    setError('')

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser()

      if (authError) throw authError

      const reviewer = authData?.user

      if (!reviewer) {
        throw new Error('Your session has expired. Please sign in again.')
      }

      const { data, error: updateError } = await supabase
        .from('contributions')
        .update({
          status,
          reviewer_id: reviewer.id,
          reviewer_note: feedback[task.id]?.trim() || null,
          reviewed_at: new Date().toISOString()
        })
        .eq('id', task.id)
        .eq('status', 'pending')
        .select('id, status')
        .maybeSingle()

      if (updateError) throw updateError

      if (!data) {
        throw new Error(
          'This contribution may already have been reviewed. Refresh the queue.'
        )
      }

      setQueue(previous =>
        previous.filter(item => item.id !== task.id)
      )

      setNotice(
        `"${task.title}" marked ${
          status === 'approved' ? 'approved' : 'needs changes'
        }.`
      )
    } catch (err) {
      console.error('Review update error:', err)
      setError(err.message || 'Unable to update this contribution.')
    } finally {
      setSavingId(null)
    }
  }

  const formatDate = value => {
    if (!value) return 'Date not provided'

    return new Date(value).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const evidenceIsUrl = value => {
    if (!value) return false

    try {
      const url = new URL(value)
      return url.protocol === 'https:' || url.protocol === 'http:'
    } catch {
      return false
    }
  }

  if (!canReview) {
    return (
      <motion.div
        className="page-content"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <div className="permission-panel">
          <AlertCircle size={24} />
          <h3>Supervisor access required</h3>
          <p>
            This area is restricted to reviewers and administrators.
            Contact your workspace administrator if you need access.
          </p>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      className="page-content"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <div className="page-heading">
        <div>
          <div className="eyebrow">SUPERVISOR WORKSPACE</div>
          <h1>Review queue</h1>
          <p>
            Check submitted work and evidence before approving a contribution.
          </p>
        </div>

        <div className="queue-total">
          <ShieldCheck size={19} />
          <strong>{queue.length}</strong>
          <span>awaiting review</span>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <button
          className="button button-outline"
          onClick={loadReviews}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {notice && (
        <div className="inline-notice">
          <Check size={16} />
          {notice}
          <button
            onClick={() => setNotice('')}
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      )}

      {error && (
        <div className="inline-notice">
          <AlertCircle size={16} />
          {error}
          <button
            onClick={() => setError('')}
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      )}

      {loading ? (
        <div className="empty-panel">
          <RefreshCw size={23} />
          <h3>Loading contributions...</h3>
          <p>Retrieving pending submissions from your database.</p>
        </div>
      ) : (
        <div className="review-list">
          {queue.map(task => (
            <article className="review-card" key={task.id}>
              <div className="review-card-head">
                <div>
                  <span className="category-tag">
                    {task.category || 'Uncategorized'}
                  </span>
                  <StatusBadge status={task.status} />
                </div>

                <span className="submitted-date">
                  <Clock3 size={14} />
                  {formatDate(task.created_at)}
                </span>
              </div>

              <h3>{task.title}</h3>

              <p className="org-name">
                {task.organization || 'Organization not provided'}
                {' · '}
                Submitted by {task.volunteer_name}
              </p>

              <p className="review-description">
                {task.description || 'No description provided.'}
              </p>

              <div className="evidence-preview">
                <FileText size={18} />

                <div>
                  <strong>Evidence reference</strong>
                  <span>
                    {task.evidence || 'No evidence reference supplied'}
                  </span>
                </div>

                {evidenceIsUrl(task.evidence) && (
                  <a
                    href={task.evidence}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open evidence"
                  >
                    <ExternalLink size={16} />
                  </a>
                )}

                <span className="private-tag">Private</span>
              </div>

              <div className="review-metrics">
                <span>
                  <strong>{Number(task.hours || 0)}h</strong>
                  {' '}claimed hours
                </span>

                <span>
                  <strong>Consent</strong>
                  {' '}
                  {task.consent ? 'Recorded' : 'Not recorded'}
                </span>

                <span>
                  <strong>Activity date</strong>
                  {' '}
                  {formatDate(task.date)}
                </span>
              </div>

              <label className="field feedback-field">
                Feedback for volunteer

                <textarea
                  rows="2"
                  value={feedback[task.id] || ''}
                  onChange={event =>
                    setFeedback(previous => ({
                      ...previous,
                      [task.id]: event.target.value
                    }))
                  }
                  placeholder="Optional note or requested clarification..."
                />
              </label>

              <div className="review-actions">
                <button
                  className="button button-outline"
                  disabled={savingId === task.id}
                  onClick={() => decide(task, 'needs_changes')}
                >
                  <MessageSquare size={16} />
                  Request changes
                </button>

                <button
                  className="button button-primary"
                  disabled={savingId === task.id || !task.consent}
                  onClick={() => decide(task, 'approved')}
                >
                  <Check size={17} />
                  {savingId === task.id ? 'Saving...' : 'Approve contribution'}
                </button>
              </div>
            </article>
          ))}

          {!queue.length && (
            <div className="empty-panel">
              <div>
                <ShieldCheck size={23} />
              </div>
              <h3>All caught up</h3>
              <p>There are no contributions waiting for review.</p>
            </div>
          )}
        </div>
      )}
    </motion.div>
  )
}

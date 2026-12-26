
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  History,
  ShieldCheck,
  CheckCircle2,
  Info
} from 'lucide-react'

import { supabase } from '../lib/supabase'

export default function Audit() {
  const [audit, setAudit] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    fetchAudit()
  }, [])

  async function fetchAudit() {
    try {
      setLoading(true)
      setErrorMessage('')

      const {
        data: { user },
        error: authError
      } = await supabase.auth.getUser()

      if (authError) throw authError

      if (!user) {
        setAudit([])
        return
      }

      // Fetch actual contribution records
      const { data: contributions, error } = await supabase
        .from('contributions')
        .select(`
          id,
          title,
          status,
          volunteer_id,
          reviewer_id,
          reviewer_note,
          created_at,
          reviewed_at
        `)
        .eq('volunteer_id', user.id)
        .order('created_at', { ascending: false })

      if (error) throw error

      const rows = contributions || []

      // Fetch actual reviewer names
      const reviewerIds = [
        ...new Set(
          rows
            .map(item => item.reviewer_id)
            .filter(Boolean)
        )
      ]

      let reviewerMap = {}

      if (reviewerIds.length > 0) {
        const { data: reviewers, error: reviewerError } =
          await supabase
            .from('profiles')
            .select('id, full_name')
            .in('id', reviewerIds)

        if (reviewerError) throw reviewerError

        reviewerMap = Object.fromEntries(
          (reviewers || []).map(profile => [
            profile.id,
            profile.full_name
          ])
        )
      }

      // Build timeline from actual database timestamps
      const events = []

      rows.forEach(item => {
        if (item.created_at) {
          events.push({
            id: `${item.id}-created`,
            action: 'Contribution submitted',
            detail: item.title,
            actor: 'You',
            time: item.created_at,
            type: 'info'
          })
        }

        if (item.reviewed_at) {
          events.push({
            id: `${item.id}-reviewed`,
            action: `Contribution ${item.status.replace('_', ' ')}`,
            detail:
              item.reviewer_note ||
              `Review completed for "${item.title}"`,
            actor:
              reviewerMap[item.reviewer_id] ||
              'Reviewer',
            time: item.reviewed_at,
            type:
              item.status === 'approved'
                ? 'success'
                : 'info'
          })
        }
      })

      events.sort(
        (a, b) =>
          new Date(b.time).getTime() -
          new Date(a.time).getTime()
      )

      setAudit(events)
    } catch (error) {
      console.error('Audit history error:', error)
      setErrorMessage(error.message || 'Unable to load audit history.')
    } finally {
      setLoading(false)
    }
  }

  function formatTime(value) {
    return new Date(value).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short'
    })
  }

  return (
    <motion.div
      className="page-content"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <div className="page-heading">
        <div>
          <div className="eyebrow">ACCOUNTABILITY LOG</div>
          <h1>Audit history</h1>
          <p>
            A timeline generated from actual contribution
            records stored in the database.
          </p>
        </div>

        <div className="queue-total">
          <History size={19} />
          <strong>{audit.length}</strong>
          <span>events logged</span>
        </div>
      </div>

      <div className="audit-intro">
        <ShieldCheck size={21} />
        <p>
          <strong>Database-backed activity.</strong>{' '}
          Submission and review events are displayed using
          timestamps and reviewer information from Supabase.
        </p>
      </div>

      <section className="surface-card audit-table">
        <div className="card-heading">
          <div>
            <h3>Recent activity</h3>
            <p>Newest events appear first</p>
          </div>
          <span className="period-pill">Latest first</span>
        </div>

        {loading && (
          <div className="empty-state">
            Loading database activity...
          </div>
        )}

        {!loading && errorMessage && (
          <div className="empty-state">
            Could not load audit history: {errorMessage}
          </div>
        )}

        {!loading && !errorMessage && audit.map(item => (
          <div className="audit-row" key={item.id}>
            <div className={`audit-icon ${item.type}`}>
              {item.type === 'success'
                ? <CheckCircle2 size={18} />
                : <Info size={18} />}
            </div>

            <div className="audit-copy">
              <strong>{item.action}</strong>
              <span>{item.detail}</span>
            </div>

            <div className="audit-actor">
              {item.actor}
            </div>

            <div className="audit-time">
              {formatTime(item.time)}
            </div>
          </div>
        ))}

        {!loading && !errorMessage && audit.length === 0 && (
          <div className="empty-state">
            No contribution activity found in the database.
          </div>
        )}
      </section>
    </motion.div>
  )
}


import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import {
  ShieldCheck,
  Clock3,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Search,
  FileText,
  CalendarDays,
  Building2,
  User,
  MessageSquare,
  ExternalLink,
  ClipboardCheck,
  Hourglass,
  XCircle
} from 'lucide-react'

import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'

export default function ReviewerDashboard({ user, isAdmin = false }) {
  const [tasks, setTasks] = useState([])
  const [notes, setNotes] = useState({})
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [savingId, setSavingId] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [filter, setFilter] = useState('pending')
  const [search, setSearch] = useState('')

  const loadTasks = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true)
      else setRefreshing(true)

      setError('')

      const { data, error } = await supabase
        .from('contributions')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error

      setTasks(data || [])
    } catch (err) {
      setError(err.message || 'Unable to load contributions.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadTasks()
  }, [loadTasks])

  async function reviewTask(task, status) {
    if (!user?.id) {
      setError('Please sign in again.')
      return
    }

    const note = (notes[task.id] || '').trim()

    if (status === 'needs_changes' && !note) {
      setError('Please explain what changes are needed.')
      return
    }

    try {
      setSavingId(task.id)
      setError('')
      setMessage('')

      const { data, error } = await supabase
        .from('contributions')
        .update({
          status,
          reviewer_id: user.id,
          reviewer_note: note || null,
          reviewed_at: new Date().toISOString()
        })
        .eq('id', task.id)
        .eq('status', 'pending')
        .select('id')

      if (error) throw error

      if (!data?.length) {
        throw new Error(
          'This contribution has already been reviewed. Refresh the queue.'
        )
      }

      setTasks(prev =>
        prev.map(item =>
          item.id === task.id
            ? { ...item, status, reviewer_id: user.id,
                reviewer_note: note || null,
                reviewed_at: new Date().toISOString() }
            : item
        )
      )

      setNotes(prev => {
        const updated = { ...prev }
        delete updated[task.id]
        return updated
      })

      setMessage(
        status === 'approved'
          ? 'Contribution approved successfully.'
          : 'Contribution returned for changes.'
      )
    } catch (err) {
      setError(err.message || 'Unable to save your review.')
    } finally {
      setSavingId(null)
    }
  }

  const pending = tasks.filter(t => t.status === 'pending')
  const approved = tasks.filter(t => t.status === 'approved')
  const needsChanges = tasks.filter(t => t.status === 'needs_changes')

  const filteredTasks = tasks.filter(task => {
    const matchesFilter =
      filter === 'all' || task.status === filter

    const query = search.toLowerCase()

    const matchesSearch =
      !query ||
      (task.title || '').toLowerCase().includes(query) ||
      (task.organization || '').toLowerCase().includes(query) ||
      (task.category || '').toLowerCase().includes(query)

    return matchesFilter && matchesSearch
  })

  if (loading) {
    return (
      <div className="review-loading">
        <div className="loading-spinner" />
        <h3>Preparing review workspace</h3>
        <p>Loading contribution records...</p>
      </div>
    )
  }

  return (
    <div className="page-content reviewer-dashboard">

      {/* HEADER */}
      <div className="reviewer-hero">
        <div>
          <div className="eyebrow">
            <ShieldCheck size={14} />
            {isAdmin ? 'ADMIN WORKSPACE' : 'SUPERVISOR WORKSPACE'}
          </div>

          <h1>
            Review <span>contributions.</span>
          </h1>

          <p>
            Review volunteer submissions, inspect evidence,
            and maintain contribution quality.
          </p>
        </div>

        <button
          className="button button-secondary refresh-button"
          onClick={() => loadTasks(false)}
          disabled={refreshing || !!savingId}
        >
          <RefreshCw
            size={17}
            className={refreshing ? 'spin' : ''}
          />
          {refreshing ? 'Refreshing...' : 'Refresh data'}
        </button>
      </div>

      {/* NOTIFICATIONS */}
      {error && (
        <div className="review-alert review-alert-error">
          <AlertCircle size={19} />
          <span>{error}</span>
          <button onClick={() => setError('')}>×</button>
        </div>
      )}

      {message && (
        <div className="review-alert review-alert-success">
          <CheckCircle2 size={19} />
          <span>{message}</span>
          <button onClick={() => setMessage('')}>×</button>
        </div>
      )}

      {/* STATS */}
      <div className="stats-grid reviewer-stats">
        <StatCard
          label="Awaiting review"
          value={pending.length}
          note="Submissions to inspect"
          icon={Clock3}
          tone="amber"
        />

        <StatCard
          label="Approved"
          value={approved.length}
          note="Verified contributions"
          icon={CheckCircle2}
          tone="mint"
        />

        <StatCard
          label="Needs changes"
          value={needsChanges.length}
          note="Returned to volunteers"
          icon={AlertCircle}
          tone="violet"
        />

        <StatCard
          label="Total submissions"
          value={tasks.length}
          note="All recorded submissions"
          icon={ShieldCheck}
          tone="blue"
        />
      </div>

      {/* REVIEW WORKSPACE */}
      <section className="surface-card reviewer-workspace">

        <div className="reviewer-section-heading">
          <div>
            <div className="section-kicker">
              <ClipboardCheck size={15} />
              CONTRIBUTION MANAGEMENT
            </div>

            <h2>Review workspace</h2>
            <p>Manage and track volunteer contributions.</p>
          </div>

          <div className="review-queue-count">
            <span>{pending.length}</span>
            <small>Pending</small>
          </div>
        </div>

        {/* FILTERS */}
        <div className="review-toolbar">

          <div className="review-tabs">
            {[
              ['pending', 'Pending', pending.length],
              ['approved', 'Approved', approved.length],
              ['needs_changes', 'Changes', needsChanges.length],
              ['all', 'All', tasks.length]
            ].map(([value, label, count]) => (
              <button
                key={value}
                className={`review-tab ${filter === value ? 'active' : ''}`}
                onClick={() => setFilter(value)}
              >
                {label}
                <span>{count}</span>
              </button>
            ))}
          </div>

          <div className="review-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search contributions..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* CONTRIBUTION LIST */}
        <div className="review-list">

          {filteredTasks.map(task => (
            <article className="review-item" key={task.id}>

              <div className="review-item-heading">

                <div className="review-title-area">
                  <div className="review-file-icon">
                    <FileText size={21} />
                  </div>

                  <div>
                    <h3>{task.title || 'Untitled contribution'}</h3>

                    <div className="review-subtitle">
                      <span>
                        <Building2 size={14} />
                        {task.organization || 'Organization not provided'}
                      </span>

                      <span>•</span>

                      <span>{task.category || 'Uncategorized'}</span>
                    </div>
                  </div>
                </div>

                <StatusBadge status={task.status} />
              </div>

              {/* DETAILS */}
              <div className="review-metadata">

                <div className="review-meta-item">
                  <User size={16} />
                  <div>
                    <small>Volunteer ID</small>
                    <strong>{task.volunteer_id || 'Not provided'}</strong>
                  </div>
                </div>

                <div className="review-meta-item">
                  <CalendarDays size={16} />
                  <div>
                    <small>Contribution date</small>
                    <strong>{task.date || 'Not provided'}</strong>
                  </div>
                </div>

                <div className="review-meta-item">
                  <Hourglass size={16} />
                  <div>
                    <small>Hours contributed</small>
                    <strong>{task.hours ?? 'Not provided'}</strong>
                  </div>
                </div>

              </div>

              {/* DESCRIPTION */}
              <div className="review-description">
                <h4>Contribution description</h4>
                <p>
                  {task.description || 'No description provided.'}
                </p>
              </div>

              {/* EVIDENCE */}
              <div className="review-evidence">
                <div>
                  <FileText size={17} />
                  <div>
                    <strong>Supporting evidence</strong>
                    <small>
                      {task.evidence
                        ? 'Evidence submitted'
                        : 'No evidence attached'}
                    </small>
                  </div>
                </div>

                {task.evidence && (
                  <a
                    href={task.evidence}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="evidence-link"
                  >
                    View evidence
                    <ExternalLink size={14} />
                  </a>
                )}
              </div>

              {/* FEEDBACK */}
              {task.status === 'pending' && (
                <div className="review-feedback">
                  <label>
                    <MessageSquare size={16} />
                    Reviewer feedback
                  </label>

                  <textarea
                    placeholder="Provide feedback or explain required corrections..."
                    value={notes[task.id] || ''}
                    onChange={e =>
                      setNotes(prev => ({
                        ...prev,
                        [task.id]: e.target.value
                      }))
                    }
                  />

                  <small>
                    Feedback is required when requesting changes.
                  </small>
                </div>
              )}

              {/* PREVIOUS REVIEW NOTE */}
              {task.status !== 'pending' && task.reviewer_note && (
                <div className="previous-review-note">
                  <MessageSquare size={16} />
                  <div>
                    <strong>Reviewer feedback</strong>
                    <p>{task.reviewer_note}</p>
                  </div>
                </div>
              )}

              {/* ACTIONS */}
              {task.status === 'pending' && (
                <div className="review-actions">

                  <button
                    className="button button-primary"
                    disabled={!!savingId}
                    onClick={() => reviewTask(task, 'approved')}
                  >
                    <CheckCircle2 size={17} />
                    {savingId === task.id ? 'Saving...' : 'Approve contribution'}
                  </button>

                  <button
                    className="button button-secondary"
                    disabled={!!savingId}
                    onClick={() => reviewTask(task, 'needs_changes')}
                  >
                    <AlertCircle size={17} />
                    Request changes
                  </button>

                </div>
              )}

            </article>
          ))}

          {/* EMPTY STATE */}
          {!filteredTasks.length && (
            <div className="review-empty">
              <div className="review-empty-icon">
                <ClipboardCheck size={30} />
              </div>

              <h3>No contributions found</h3>

              <p>
                {search
                  ? 'Try a different search term.'
                  : filter === 'pending'
                    ? 'Your review queue is clear. There are no pending submissions.'
                    : 'There are no contributions in this category yet.'}
              </p>

              {(search || filter !== 'pending') && (
                <button
                  className="button button-secondary"
                  onClick={() => {
                    setSearch('')
                    setFilter('pending')
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
          )}

        </div>
      </section>
    </div>
  )
}

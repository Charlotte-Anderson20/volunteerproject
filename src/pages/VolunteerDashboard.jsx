
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowUpRight,
  ArrowRight,
  CheckCircle2,
  Clock3,
  FileCheck2,
  Plus,
  Sparkles,
  ShieldCheck,
  CalendarDays,
  Activity
} from 'lucide-react'

import { supabase } from '../lib/supabase'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'

export default function VolunteerDashboard({ user }) {
  const navigate = useNavigate()

  const [tasks, setTasks] = useState([])
  const [audit, setAudit] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadDashboard() {
      try {
        setLoading(true)
        setError('')

        if (!supabase) {
          throw new Error('Supabase is not configured.')
        }

        if (!user?.id) {
          throw new Error('Please sign in to view your dashboard.')
        }

        // Verify the user's actual role
        const { data: profile, error: profileError } =
          await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single()

        if (profileError) throw profileError

        if (profile.role !== 'volunteer') {
          throw new Error(
            'This dashboard is only available to volunteers.'
          )
        }

        // Fetch only this volunteer's contributions
        const { data: contributions, error: contributionError } =
          await supabase
            .from('contributions')
            .select('*')
            .eq('volunteer_id', user.id)
            .order('created_at', { ascending: false })

        if (contributionError) throw contributionError

        const rows = contributions || []

        // Retrieve reviewer names
        const reviewerIds = [
          ...new Set(
            rows
              .map(item => item.reviewer_id)
              .filter(Boolean)
          )
        ]

        let reviewerMap = {}

        if (reviewerIds.length) {
          const { data: reviewers, error: reviewerError } =
            await supabase
              .from('profiles')
              .select('id, full_name')
              .in('id', reviewerIds)

          if (reviewerError) throw reviewerError

          reviewerMap = Object.fromEntries(
            (reviewers || []).map(item => [
              item.id,
              item.full_name
            ])
          )
        }

        // Build recent review activity
        const activity = rows
          .filter(item => item.reviewed_at)
          .map(item => ({
            id: item.id,
            action:
              item.status === 'approved'
                ? 'Contribution approved'
                : item.status === 'needs_changes'
                  ? 'Changes requested'
                  : `Contribution ${item.status}`,
            detail: item.reviewer_note || item.title,
            created_at: item.reviewed_at,
            actor: reviewerMap[item.reviewer_id] || 'Reviewer'
          }))
          .sort(
            (a, b) =>
              new Date(b.created_at) - new Date(a.created_at)
          )
          .slice(0, 20)

        if (active) {
          setTasks(rows)
          setAudit(activity)
        }
      } catch (err) {
        if (active) setError(err.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadDashboard()

    return () => {
      active = false
    }
  }, [user?.id])

  const approved = tasks.filter(
    task => task.status === 'approved'
  )

  const pending = tasks.filter(
    task => task.status === 'pending'
  )

  const needsChanges = tasks.filter(
    task => task.status === 'needs_changes'
  )

  const hours = approved.reduce(
    (total, task) => total + Number(task.hours || 0),
    0
  )

  const formatDate = date => {
    if (!date) return 'Date unavailable'

    return new Date(date).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
  }

  const displayName =
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    'Volunteer'

  if (loading) {
    return (
      <div className="page-content">
        <p className="empty-state">
          Loading your contribution records...
        </p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page-content">
        <div className="auth-message">{error}</div>

        <button
          className="button button-primary"
          onClick={() => window.location.reload()}
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <motion.div
      className="page-content"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {/* PAGE HEADING */}
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            {new Date().toLocaleDateString('en-GB', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            }).toUpperCase()}
          </div>

          <h1>
            Your impact, <span>made visible.</span>
          </h1>

          <p>
            Welcome back, {displayName}. Track your volunteer
            contributions and verified impact.
          </p>
        </div>

        <button
          className="button button-primary"
          onClick={() => navigate('/contributions')}
        >
          <Plus size={18} />
          Add contribution
        </button>
      </div>

      {/* WELCOME PANEL */}
      <section className="welcome-panel">
        <div className="welcome-orb orb-one" />
        <div className="welcome-orb orb-two" />

        <div className="welcome-content">
          <div className="welcome-kicker">
            <Sparkles size={15} />
            YOUR VOLUNTEER JOURNEY
          </div>

          <h2>
            Good work deserves
            <br />
            to be <em>recognized.</em>
          </h2>

          <p>
            You have recorded {tasks.length} contributions,
            with {hours} verified hours.
          </p>

          <button
            className="welcome-link"
            onClick={() => navigate('/contributions')}
          >
            Record your latest work
            <ArrowUpRight size={16} />
          </button>
        </div>

        <div className="welcome-illustration">
          <div className="ill-card ill-main">
            <div className="ill-check">
              <CheckCircle2 size={22} />
            </div>

            <span>YOUR VERIFIED IMPACT</span>

            <strong>
              {hours} Verified
              <br />
              Volunteer Hours
            </strong>

            <div className="ill-bottom">
              <div className="mini-avatar">VP</div>
              <span>VolunteerProof</span>
              <b>+{hours} hrs</b>
            </div>
          </div>

          <div className="ill-stamp">
            <ShieldCheck size={27} />
            <span>TRUSTED<br />IMPACT</span>
          </div>

          <div className="ill-spark spark-a">✳</div>
          <div className="ill-spark spark-b">✦</div>
        </div>
      </section>

      {/* STATISTICS */}
      <div className="section-heading">
        <div>
          <h2>At a glance</h2>
          <p>Statistics from your actual database records.</p>
        </div>

        <span className="period-pill">
          <CalendarDays size={14} />
          All time
        </span>
      </div>

      <div className="stats-grid">
        <StatCard
          label="Verified hours"
          value={`${hours.toFixed(hours % 1 ? 1 : 0)}h`}
          note="Approved contributions only"
          icon={Clock3}
          tone="mint"
          delay={0.04}
        />

        <StatCard
          label="Approved contributions"
          value={String(approved.length).padStart(2, '0')}
          note="Supervisor confirmed"
          icon={FileCheck2}
          tone="blue"
          delay={0.09}
        />

        <StatCard
          label="Awaiting review"
          value={String(pending.length).padStart(2, '0')}
          note="Pending contributions"
          icon={Activity}
          tone="amber"
          delay={0.14}
        />

        <StatCard
          label="Needs changes"
          value={String(needsChanges.length).padStart(2, '0')}
          note="Reviewer feedback"
          icon={ShieldCheck}
          tone="violet"
          delay={0.19}
        />
      </div>

      {/* CONTRIBUTIONS AND ACTIVITY */}
      <div className="dashboard-columns">
        <section className="surface-card recent-card">
          <div className="card-heading">
            <div>
              <h3>Recent contributions</h3>
              <p>Your latest database records</p>
            </div>

            <button
              className="text-button"
              onClick={() => navigate('/contributions')}
            >
              View all <ArrowRight size={15} />
            </button>
          </div>

          <div className="contribution-list">
            {tasks.slice(0, 4).map((task, i) => (
              <div className="contribution-row" key={task.id}>
                <div className={`row-icon row-icon-${i % 3}`}>
                  {i % 3 === 0
                    ? <Activity size={18} />
                    : i % 3 === 1
                      ? <CheckCircle2 size={18} />
                      : <Sparkles size={18} />}
                </div>

                <div className="row-main">
                  <strong>{task.title}</strong>

                  <span>
                    {task.organization || 'Organization not provided'}
                    {' · '}
                    {formatDate(task.date || task.created_at)}
                  </span>
                </div>

                <div className="row-hours">
                  {Number(task.hours || 0)}h
                </div>

                <StatusBadge status={task.status} />
              </div>
            ))}

            {!tasks.length && (
              <p className="empty-state">
                No contributions found. Add your first contribution.
              </p>
            )}
          </div>
        </section>

        <section className="surface-card activity-card">
          <div className="card-heading">
            <div>
              <h3>Contribution history</h3>
              <p>Approval updates and supervisor feedback</p>
            </div>

            <button
            className="icon-button subtle"
            aria-label="View contribution history"
            onClick={() => navigate('/contributions')}
          >
            <ArrowUpRight size={18} />
          </button>
          </div>

          <div className="timeline">
            {audit.slice(0, 4).map(item => (
              <div className="timeline-item" key={item.id}>
                <div className="timeline-dot approved" />

                <div>
                  <strong>{item.action}</strong>
                  <p>{item.detail}</p>

                  <span>
                    {formatDate(item.created_at)}
                    {' · '}
                    {item.actor}
                  </span>
                </div>
              </div>
            ))}

            {!audit.length && (
              <p className="empty-state">
                No reviewed contributions yet.
              </p>
            )}
          </div>

          <button
          className="full-link"
          onClick={() => navigate('/contributions')}
        >
          View contribution history <ArrowRight size={15} />
        </button>
        </section>
      </div>

      {/* PRIVACY */}
      <div className="privacy-note">
        <div>
          <ShieldCheck size={19} />
        </div>

        <p>
          <strong>You stay in control.</strong>
          {' '}
          Your evidence and personal details remain protected.
          Only approved fields are shown on public verification pages.
        </p>

        <button onClick={() => navigate('/settings')}>
          Privacy settings
          <ArrowUpRight size={15} />
        </button>
      </div>
    </motion.div>
  )
}

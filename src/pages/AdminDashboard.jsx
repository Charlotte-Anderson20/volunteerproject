
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Users,
  UserCheck,
  ShieldCheck,
  FileCheck2,
  Clock3,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  ArrowUpRight,
  RefreshCw,
  Activity,
  CalendarDays,
  ClipboardList,
  UserPlus
} from 'lucide-react'

import { supabase } from '../lib/supabase'
import StatusBadge from '../components/StatusBadge'

export default function AdminDashboard({ user }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [stats, setStats] = useState({
    volunteers: 0,
    reviewers: 0,
    admins: 0,
    contributions: 0,
    pending: 0,
    approved: 0,
    needsChanges: 0,
    revoked: 0,
    hours: 0
  })

  const [recentContributions, setRecentContributions] = useState([])
  const [recentReviewers, setRecentReviewers] = useState([])

  const loadDashboard = async () => {
    setLoading(true)
    setError('')

    try {
      // Load actual profiles.
      const { data: profiles, error: profilesError } =
        await supabase
          .from('profiles')
          .select('id, full_name, role, created_at')
          .order('created_at', { ascending: false })

      if (profilesError) throw profilesError

      // Load actual contribution records.
      const { data: contributions, error: contributionsError } =
        await supabase
          .from('contributions')
          .select(`
            id,
            volunteer_id,
            reviewer_id,
            title,
            organization,
            status,
            hours,
            created_at,
            reviewed_at
          `)
          .order('created_at', { ascending: false })

      if (contributionsError) throw contributionsError

      const allProfiles = profiles || []
      const allContributions = contributions || []

      const volunteers = allProfiles.filter(
        p => p.role === 'volunteer'
      )

      const reviewers = allProfiles.filter(
        p => p.role === 'reviewer'
      )

      const admins = allProfiles.filter(
        p => p.role === 'admin'
      )

      const countStatus = status =>
        allContributions.filter(
          c => c.status === status
        ).length

      const totalHours = allContributions
        .filter(c => c.status === 'approved')
        .reduce(
          (total, c) => total + (Number(c.hours) || 0),
          0
        )

      setStats({
        volunteers: volunteers.length,
        reviewers: reviewers.length,
        admins: admins.length,
        contributions: allContributions.length,
        pending: countStatus('pending'),
        approved: countStatus('approved'),
        needsChanges: countStatus('needs_changes'),
        revoked: countStatus('revoked'),
        hours: totalHours
      })

      // Match volunteer names with contribution records.
      const profileMap = new Map(
        allProfiles.map(p => [p.id, p.full_name])
      )

      setRecentContributions(
        allContributions.slice(0, 7).map(c => ({
          ...c,
          volunteer_name:
            profileMap.get(c.volunteer_id) || 'Unknown volunteer',
          reviewer_name:
            profileMap.get(c.reviewer_id) || 'Not assigned'
        }))
      )

      // Calculate reviewer activity.
      const reviewerActivity = reviewers.map(reviewer => {
        const assigned = allContributions.filter(
          c => c.reviewer_id === reviewer.id
        )

        const completed = assigned.filter(
          c => ['approved', 'needs_changes', 'revoked']
            .includes(c.status)
        )

        return {
          ...reviewer,
          assigned: assigned.length,
          completed: completed.length,
          pending: assigned.filter(
            c => c.status === 'pending'
          ).length
        }
      })

      setRecentReviewers(
        reviewerActivity
          .sort((a, b) => b.completed - a.completed)
          .slice(0, 5)
      )

    } catch (err) {
      console.error('Admin dashboard error:', err)
      setError(err.message || 'Unable to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  const statCards = [
    {
      label: 'Total Volunteers',
      value: stats.volunteers,
      icon: Users,
      color: 'green',
      description: 'Registered volunteers'
    },
    {
      label: 'Total Reviewers',
      value: stats.reviewers,
      icon: UserCheck,
      color: 'blue',
      description: 'Active reviewer accounts'
    },
    {
      label: 'Contributions',
      value: stats.contributions,
      icon: FileCheck2,
      color: 'purple',
      description: 'All submitted records'
    },
    {
      label: 'Pending Reviews',
      value: stats.pending,
      icon: Clock3,
      color: 'orange',
      description: 'Awaiting review'
    }
  ]

  const completionRate = stats.contributions
    ? Math.round(
        (stats.approved / stats.contributions) * 100
      )
    : 0

  if (loading) {
    return (
      <div className="admin-loading">
        <RefreshCw className="spin" size={24} />
        <p>Loading administrator dashboard...</p>
      </div>
    )
  }

  return (
    <motion.div
      className="page-content admin-dashboard"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      {/* Header */}
      <div className="admin-heading">
        <div>
          <span className="admin-kicker">
            VOLUNTEERPROOF ADMINISTRATION
          </span>

          <h1>Admin Dashboard</h1>

          <p>
            Welcome back, {user?.user_metadata?.full_name || 'Administrator'}.
            Here's what's happening across your platform.
          </p>
        </div>

        <button
          className="admin-refresh"
          onClick={loadDashboard}
        >
          <RefreshCw size={16} />
          Refresh data
        </button>
      </div>

      {error && (
        <div className="admin-error">
          <AlertCircle size={18} />
          {error}
          <button onClick={loadDashboard}>Retry</button>
        </div>
      )}

      {/* Overview cards */}
      <div className="admin-stats-grid">
        {statCards.map((card, index) => {
          const Icon = card.icon

          return (
            <motion.div
              key={card.label}
              className="admin-stat-card"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.07 }}
            >
              <div className="admin-stat-top">
                <span>{card.label}</span>
                <div className={`admin-stat-icon ${card.color}`}>
                  <Icon size={20} />
                </div>
              </div>

              <strong>{card.value.toLocaleString()}</strong>
              <small>{card.description}</small>
            </motion.div>
          )
        })}
      </div>

      {/* Platform summary */}
      <div className="admin-section-heading">
        <div>
          <h2>Platform performance</h2>
          <p>Contribution verification overview</p>
        </div>
      </div>

      <div className="admin-performance-grid">
        <div className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h3>Verification status</h3>
              <p>Contribution review breakdown</p>
            </div>
            <ShieldCheck size={21} />
          </div>

          {[
            { label: 'Approved', value: stats.approved, color: '#21845b' },
            { label: 'Pending', value: stats.pending, color: '#d99a35' },
            { label: 'Needs changes', value: stats.needsChanges, color: '#d66a48' },
            { label: 'Revoked', value: stats.revoked, color: '#8a9190' }
          ].map(item => {
            const percentage = stats.contributions
              ? (item.value / stats.contributions) * 100
              : 0

            return (
              <div className="admin-progress-item" key={item.label}>
                <div className="admin-progress-label">
                  <span>{item.label}</span>
                  <strong>{item.value}</strong>
                </div>

                <div className="admin-progress-track">
                  <div
                    className="admin-progress-fill"
                    style={{
                      width: `${percentage}%`,
                      background: item.color
                    }}
                  />
                </div>
              </div>
            )
          })}
        </div>

        <div className="admin-panel admin-completion">
          <div className="admin-panel-heading">
            <div>
              <h3>Approval rate</h3>
              <p>Approved contributions / all submissions</p>
            </div>
            <TrendingUp size={21} />
          </div>

          <div className="admin-rate">
            <strong>{completionRate}%</strong>
            <span>Approved</span>
          </div>

          <div className="admin-progress-track">
            <div
              className="admin-progress-fill"
              style={{ width: `${completionRate}%` }}
            />
          </div>

          <div className="admin-summary-row">
            <span>Total approved</span>
            <strong>{stats.approved}</strong>
          </div>

          <div className="admin-summary-row">
            <span>Total submissions</span>
            <strong>{stats.contributions}</strong>
          </div>

          <div className="admin-summary-row">
            <span>Verified volunteer hours</span>
            <strong>{stats.hours.toLocaleString()} hrs</strong>
          </div>
        </div>
      </div>

      {/* Recent contributions */}
      <div className="admin-section-heading">
        <div>
          <h2>Recent contributions</h2>
          <p>Latest submissions across all volunteers</p>
        </div>
      </div>

      <div className="admin-panel admin-table-panel">
        {recentContributions.length === 0 ? (
          <div className="admin-empty">
            <ClipboardList size={32} />
            <strong>No contributions yet</strong>
            <p>Submitted contributions will appear here.</p>
          </div>
        ) : (
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Contribution</th>
                  <th>Volunteer</th>
                  <th>Hours</th>
                  <th>Status</th>
                  <th>Submitted</th>
                </tr>
              </thead>

              <tbody>
                {recentContributions.map(item => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.title}</strong>
                      <small>{item.organization || 'No organization'}</small>
                    </td>

                    <td>{item.volunteer_name}</td>

                    <td>{Number(item.hours) || 0} hrs</td>

                    <td>
                      <StatusBadge status={item.status} />
                    </td>

                    <td>
                      {item.created_at
                        ? new Date(item.created_at).toLocaleDateString()
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reviewer performance */}
      <div className="admin-section-heading">
        <div>
          <h2>Reviewer activity</h2>
          <p>Contribution assignments and completed reviews</p>
        </div>
      </div>

      <div className="admin-panel admin-table-panel">
        {recentReviewers.length === 0 ? (
          <div className="admin-empty">
            <UserCheck size={32} />
            <strong>No reviewers found</strong>
            <p>Reviewer accounts will appear here.</p>
          </div>
        ) : (
          <div className="admin-reviewer-list">
            {recentReviewers.map(reviewer => (
              <div className="admin-reviewer-row" key={reviewer.id}>
                <div className="admin-reviewer-avatar">
                  {(reviewer.full_name || 'R')
                    .charAt(0).toUpperCase()}
                </div>

                <div className="admin-reviewer-info">
                  <strong>{reviewer.full_name || 'Unnamed reviewer'}</strong>
                  <small>
                    {reviewer.completed} completed · {reviewer.pending} pending
                  </small>
                </div>

                <div className="admin-reviewer-total">
                  <strong>{reviewer.assigned}</strong>
                  <small>Assigned</small>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick links */}
      <div className="admin-section-heading">
        <div>
          <h2>Administration</h2>
          <p>Manage your VolunteerProof workspace</p>
        </div>
      </div>

      <div className="admin-quick-grid">
        <a href="/reviewer-management" className="admin-quick-card">
          <UserPlus size={21} />
          <div>
            <strong>Manage reviewers</strong>
            <small>Invite and manage reviewer accounts</small>
          </div>
          <ArrowUpRight size={17} />
        </a>

        <a href="/reviews" className="admin-quick-card">
          <ClipboardList size={21} />
          <div>
            <strong>Review queue</strong>
            <small>Monitor pending contributions</small>
          </div>
          <ArrowUpRight size={17} />
        </a>

        <a href="/audit" className="admin-quick-card">
          <Activity size={21} />
          <div>
            <strong>Review history</strong>
            <small>Inspect previous review activity</small>
          </div>
          <ArrowUpRight size={17} />
        </a>
      </div>
    </motion.div>
  )
}


import { useCallback, useEffect, useState } from 'react'
import {
  Routes,
  Route,
  useLocation,
  useNavigate,
  Navigate
} from 'react-router-dom'

import { supabase, isSupabaseConfigured } from './lib/supabase'
import { demoUser, initialTasks, initialAudit } from './lib/demoData'
import { isShareableContribution } from './lib/verification'
import ReviewerManagement from './pages/ReviewerManagement'
import AdminDashboard from './pages/AdminDashboard'
import Dashboard from './pages/Dashboard'

import Sidebar from './components/Sidebar'
import Topbar from './components/Topbar'
import Contributions from './pages/Contributions'
import Reviews from './pages/Reviews'
import Audit from './pages/Audit'
import SettingsPage from './pages/Settings'
import PublicVerification from './pages/PublicVerification'
import Auth from './pages/Auth'
import AcceptInvitation from './pages/AcceptInvitation'

export default function App() {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [role, setRole] = useState(null)
  const [profileName, setProfileName] = useState(null)

  const [tasks, setTasks] = useState(
    initialTasks.map(task => ({ ...task, consent: true }))
  )

  const [audit, setAudit] = useState(initialAudit)
  const [menuOpen, setMenuOpen] = useState(false)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [profileLoading, setProfileLoading] = useState(isSupabaseConfigured)

  const location = useLocation()
  const navigate = useNavigate()

  const publicRoute = location.pathname.startsWith('/verify/')
  const invitationRoute =
  location.pathname === '/accept-invitation'

  // --------------------------------------------------
  // Authentication
  // --------------------------------------------------

  useEffect(() => {
    if (!supabase) {
      setUser(demoUser)
      setRole('volunteer')
      setProfileName(demoUser?.user_metadata?.full_name || 'Demo User')
      setLoading(false)
      setProfileLoading(false)
      return
    }

    let active = true

    const initializeAuth = async () => {
      const { data, error } = await supabase.auth.getSession()

      if (!active) return

      if (error) {
        console.error('Session error:', error.message)
      }

      setSession(data?.session || null)
      setUser(data?.session?.user || null)
      setLoading(false)
    }

    initializeAuth()

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return

      setSession(nextSession)
      setUser(nextSession?.user || null)

      // Reset account-specific information when the account changes.
      setRole(null)
      setProfileName(null)
      setProfileLoading(Boolean(nextSession?.user))
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  // --------------------------------------------------
  // Load authenticated user's profile and role
  // --------------------------------------------------

  useEffect(() => {
    if (!supabase) return

    if (!session?.user) {
      setRole(null)
      setProfileName(null)
      setProfileLoading(false)
      return
    }

    let active = true

    const loadProfile = async () => {
      setProfileLoading(true)

      const { data, error } = await supabase
        .from('profiles')
        .select('role, full_name')
        .eq('id', session.user.id)
        .single()

      if (!active) return

      if (error) {
        console.error('Profile loading error:', error.message)
        setRole(null)
        setProfileName(null)
      } else {
        const validRoles = ['volunteer', 'reviewer', 'admin']

        if (validRoles.includes(data?.role)) {
          setRole(data.role)
          setProfileName(data.full_name || null)
        } else {
          setRole(null)
          setProfileName(null)
        }
      }

      setProfileLoading(false)
    }

    loadProfile()

    return () => {
      active = false
    }
  }, [session?.user?.id])

  // --------------------------------------------------
  // Audit logging (local UI history)
  // --------------------------------------------------

  const log = useCallback((action, detail) => {
    setAudit(previous => [
      {
        id: crypto.randomUUID(),
        action,
        detail,
        actor:
          profileName ||
          user?.user_metadata?.full_name ||
          user?.email ||
          'User',
        time: 'Just now',
        type: 'info'
      },
      ...previous
    ])
  }, [user, profileName])

  // --------------------------------------------------
  // Add contribution
  // --------------------------------------------------

  const addTask = async (task) => {
    if (!user) {
      throw new Error('Please sign in before submitting a contribution.')
    }

    if (role !== 'volunteer') {
      throw new Error('Only volunteers can submit contributions.')
    }

    const contribution = {
      title: task.title,
      organization: task.organization,
      category: task.category,
      date: task.date,
      hours: Number(task.hours),
      description: task.description,
      evidence: task.evidence || null,
      consent: Boolean(task.consent)
    }

    if (!contribution.consent) {
      throw new Error('Consent is required before submitting.')
    }

    if (supabase) {
      const { data, error } = await supabase
        .from('contributions')
        .insert({
          ...contribution,
          volunteer_id: user.id,
          status: 'pending'
        })
        .select()
        .single()

      if (error) throw error

      setTasks(previous => [data, ...previous])
    } else {
      const next = {
        ...contribution,
        id: crypto.randomUUID(),
        volunteer_id: user.id,
        status: 'pending',
        created_at: new Date().toISOString()
      }

      setTasks(previous => [next, ...previous])
    }

    log('Contribution submitted', contribution.title)
  }

  // --------------------------------------------------
  // Update contribution
  // --------------------------------------------------

  const updateTask = async (id, updates) => {
    const target = tasks.find(task => task.id === id)

    if (!target) {
      throw new Error('Contribution not found.')
    }

    const isReviewer = role === 'reviewer' || role === 'admin'
    const isOwner = target.volunteer_id === user?.id

    let allowedUpdates = {}

    if (isReviewer) {
      const allowedReviewFields = [
        'status',
        'reviewer_note'
      ]

      for (const key of allowedReviewFields) {
        if (Object.prototype.hasOwnProperty.call(updates, key)) {
          allowedUpdates[key] = updates[key]
        }
      }

      if (Object.prototype.hasOwnProperty.call(allowedUpdates, 'status')) {
        if (!['approved', 'needs_changes', 'revoked'].includes(allowedUpdates.status)) {
          throw new Error('Invalid review status.')
        }

        allowedUpdates.reviewer_id = user.id
        allowedUpdates.reviewed_at = new Date().toISOString()
      }
    } else if (role === 'volunteer' && isOwner) {
      if (!['pending', 'needs_changes'].includes(target.status)) {
        throw new Error('This contribution can no longer be edited.')
      }

      const allowedVolunteerFields = [
        'title',
        'organization',
        'category',
        'date',
        'hours',
        'description',
        'evidence',
        'consent'
      ]

      for (const key of allowedVolunteerFields) {
        if (Object.prototype.hasOwnProperty.call(updates, key)) {
          allowedUpdates[key] = updates[key]
        }
      }

      if (allowedUpdates.hours !== undefined) {
        allowedUpdates.hours = Number(allowedUpdates.hours)
      }
    } else {
      throw new Error('You do not have permission to update this contribution.')
    }

    if (Object.keys(allowedUpdates).length === 0) {
      throw new Error('No valid changes were provided.')
    }

    if (supabase && !String(id).startsWith('t')) {
      let query = supabase
        .from('contributions')
        .update(allowedUpdates)
        .eq('id', id)

      if (isReviewer) {
        query = query.eq('status', 'pending')
      }

      const { data, error } = await query.select().maybeSingle()

      if (error) throw error

      if (!data) {
        throw new Error(
          'The contribution was not updated. It may have already been reviewed or you may not have permission.'
        )
      }

      setTasks(previous =>
        previous.map(task => task.id === id ? data : task)
      )
    } else {
      setTasks(previous =>
        previous.map(task =>
          task.id === id
            ? { ...task, ...allowedUpdates }
            : task
        )
      )
    }

    if (allowedUpdates.status) {
      log(
        `Contribution ${allowedUpdates.status.replace('_', ' ')}`,
        target.title
      )
    }
  }

  // --------------------------------------------------
  // Share contribution
  // --------------------------------------------------

  const share = async (task) => {
    if (!isShareableContribution(task)) {
      throw new Error('This contribution is not eligible for public verification.')
    }

    if (!user || task.volunteer_id !== user.id) {
      throw new Error('You can only share your own contributions.')
    }

    if (!supabase) {
      const demoToken = `demo-${task.id}`

      log('Verification link created', task.title)

      return `${window.location.origin}/verify/${demoToken}`
    }

    const token = crypto.randomUUID().replaceAll('-', '')

    const { data, error } = await supabase
      .from('verification_links')
      .insert({
        token,
        contribution_id: task.id,
        revoked_at: null
      })
      .select('token')
      .single()

    if (error) throw error

    log('Verification link created', task.title)

    return `${window.location.origin}/verify/${data.token}`
  }

  // --------------------------------------------------
  // Sign out
  // --------------------------------------------------

  
      const signOut = async () => {
        if (supabase) {
          const { error } = await supabase.auth.signOut()

          if (error) {
            console.error('Sign out error:', error.message)
            throw error
          }
        } else {
          setUser(null)
          setSession(null)
          setRole(null)
          setProfileName(null)
        }
      }


  // --------------------------------------------------
  // Public verification page
  // --------------------------------------------------

  if (publicRoute) {
    return <PublicVerification tasks={tasks} />
  }

  if (invitationRoute) {
  return <AcceptInvitation />
}

  // --------------------------------------------------
  // Loading screen
  // --------------------------------------------------

  if (loading || (user && profileLoading)) {
    return (
      <div className="loading-screen">
        <div className="loader-mark">V</div>
        <span>Preparing your workspace...</span>
      </div>
    )
  }

  // --------------------------------------------------
  // Authentication page
  // --------------------------------------------------

  if (!user) {
    return (
      <Auth
        onSignedIn={(signedInUser) => {
          if (!supabase) {
            setUser(signedInUser)
            setRole('volunteer')
            return
          }

          setUser(signedInUser)
          setSession({ user: signedInUser })
        }}
      />
    )
  }

  // --------------------------------------------------
  // Profile / role error
  // --------------------------------------------------

  if (!role) {
    return (
      <div className="loading-screen">
        <div className="loader-mark">V</div>
        <h2>Profile not available</h2>
        <p>
          Your account does not have a valid VolunteerProof role.
          Please contact an administrator.
        </p>
        <button onClick={signOut}>
          Sign out
        </button>
      </div>
    )
  }

  // --------------------------------------------------
  // Role-based application
  // --------------------------------------------------

  const reviewer = role === 'reviewer' || role === 'admin'

  return (
    <div className="app-shell">

      <Sidebar
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        role={role}
      />

      <main className="main-area">

        <Topbar
          user={user}
          role={role}
          onMenu={() => setMenuOpen(true)}
        />

        {!isSupabaseConfigured && (
          <div className="demo-banner">
            <span className="online-dot" />
            Demo mode · Connect Supabase to enable authentication
            and persistent records.
          </div>
        )}

        <div className="page-wrap">

          <Routes>

            {/* Dashboard chooses the correct role workspace */}
            <Route
              path="/"
              element={
                role === 'admin'
                  ? <AdminDashboard user={user} />
                  : <Dashboard
                      user={user}
                      role={role}
                    />
              }
            />
           

            <Route
            path="/reviewer-management"
            element={
              role === 'admin'
                ? <ReviewerManagement />
                : <Navigate to="/" replace />
            }
          />

            {/* Volunteers only */}
            <Route
              path="/contributions"
              element={
                role === 'volunteer'
                  ? (
                    <Contributions
                      tasks={tasks.filter(task =>
                        !supabase || task.volunteer_id === user.id
                      )}
                      onAdd={addTask}
                      onUpdate={updateTask}
                      onShare={share}
                    />
                  )
                  : <Navigate to="/" replace />
              }
            />

            {/* Reviewers and admins only */}
            <Route
              path="/reviews"
              element={
                reviewer
                  ? (
                    <Reviews
                      tasks={tasks}
                      onUpdate={updateTask}
                      role={role}
                    />
                  )
                  : <Navigate to="/" replace />
              }
            />

            {/* Review history: reviewers and admins */}
            <Route
              path="/audit"
              element={
                reviewer
                  ? <Audit audit={audit} />
                  : <Navigate to="/" replace />
              }
            />

            {/* Settings */}
            <Route
              path="/settings"
              element={
                <SettingsPage
                  user={user}
                  role={role}
                  onSignOut={signOut}
                />
              }
            />

            <Route
            path="/verify/:token"
            element={<PublicVerification />}
          />

            {/* Unknown route */}
            <Route
              path="*"
              element={<Navigate to="/" replace />}
            />

          </Routes>

        </div>
      </main>
    </div>
  )
}


import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import VolunteerDashboard from './VolunteerDashboard'
import ReviewerDashboard from './ReviewerDashboard'

export default function Dashboard() {
  const [user, setUser] = useState(null)
  const [role, setRole] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const navigate = useNavigate()

  useEffect(() => {
    let active = true

    async function loadUserRole() {
      try {
        if (!supabase) {
          throw new Error('Supabase is not configured.')
        }

        const { data: authData, error: authError } =
          await supabase.auth.getUser()

        if (authError) throw authError

        const currentUser = authData.user

        if (!currentUser) {
          navigate('/login', { replace: true })
          return
        }

        const { data: profile, error: profileError } =
          await supabase
            .from('profiles')
            .select('role')
            .eq('id', currentUser.id)
            .single()

        if (profileError) throw profileError

        if (!['volunteer', 'reviewer', 'admin'].includes(profile.role)) {
          throw new Error('Your account role is not recognized.')
        }

        if (active) {
          setUser(currentUser)
          setRole(profile.role)
        }
      } catch (err) {
        if (active) setError(err.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadUserRole()

    return () => {
      active = false
    }
  }, [navigate])

  if (loading) {
    return (
      <div className="page-content">
        Loading your secure workspace...
      </div>
    )
  }

  if (error) {
    return (
      <div className="page-content">
        <div className="auth-message">{error}</div>
      </div>
    )
  }

  if (role === 'reviewer') {
    return <ReviewerDashboard user={user} />
  }

  if (role === 'admin') {
    return <ReviewerDashboard user={user} isAdmin />
  }

  if (role === 'volunteer') {
    return <VolunteerDashboard user={user} />
  }

  return null
}

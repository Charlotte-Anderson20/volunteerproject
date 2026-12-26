
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  UserRound,
  Shield,
  LockKeyhole,
  LogOut,
  ChevronRight,
  Database,
  Eye,
  RefreshCw,
  AlertCircle
} from 'lucide-react'

import { supabase } from '../lib/supabase'

export default function SettingsPage({ user, role, onSignOut }) {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    const loadProfile = async () => {
      if (!user?.id || !supabase) {
        setLoading(false)
        return
      }

      setLoading(true)
      setError('')

      const { data, error: profileError } = await supabase
        .from('profiles')
        .select('id, full_name, role, created_at, updated_at')
        .eq('id', user.id)
        .single()

      if (!active) return

      if (profileError) {
        console.error('Settings profile error:', profileError)
        setError(profileError.message)
      } else {
        setProfile(data)
      }

      setLoading(false)
    }

    loadProfile()

    return () => {
      active = false
    }
  }, [user?.id])

  const name =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    'User'

  const currentRole = profile?.role || role || 'Not assigned'

  const roleLabels = {
    volunteer: 'Volunteer',
    reviewer: 'Reviewer',
    admin: 'Administrator'
  }

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0])
    .join('')
    .toUpperCase()

  const formatDate = value => {
    if (!value) return 'Not available'

    return new Date(value).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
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
          <div className="eyebrow">PREFERENCES & CONTROL</div>
          <h1>Settings</h1>
          <p>
            View your account information, workspace access and privacy details.
          </p>
        </div>
      </div>

      {loading && (
        <div className="empty-panel">
          <RefreshCw size={22} />
          <h3>Loading account information...</h3>
        </div>
      )}

      {error && (
        <div className="inline-notice">
          <AlertCircle size={16} />
          Unable to retrieve your complete profile: {error}
        </div>
      )}

      {!loading && (
        <div className="settings-layout">
          <div className="settings-main">

            {/* Actual account information */}
            <section className="surface-card settings-card">
              <div className="settings-title">
                <UserRound size={19} />
                <div>
                  <h3>Profile information</h3>
                  <p>Information retrieved from your account</p>
                </div>
              </div>

              <div className="profile-preview">
                <div className="avatar avatar-large">
                  {initials}
                </div>

                <div>
                  <strong>{name}</strong>
                  <span>{user?.email || 'Email unavailable'}</span>
                </div>

                <span className="role-pill">
                  {roleLabels[currentRole] || currentRole}
                </span>
              </div>

              <div className="setting-row">
                <div>
                  <strong>Full name</strong>
                  <span>{name}</span>
                </div>
                <span className="setting-readonly">
                  Database profile
                </span>
              </div>

              <div className="setting-row">
                <div>
                  <strong>Email address</strong>
                  <span>{user?.email || 'Not available'}</span>
                </div>
                <span className="setting-readonly">
                  Authentication account
                </span>
              </div>

              <div className="setting-row">
                <div>
                  <strong>Workspace role</strong>
                  <span>Determines your available permissions</span>
                </div>
                <span className="role-pill">
                  {roleLabels[currentRole] || currentRole}
                </span>
              </div>

              <div className="setting-row">
                <div>
                  <strong>Account created</strong>
                  <span>{formatDate(user?.created_at)}</span>
                </div>
              </div>

              <div className="setting-row">
                <div>
                  <strong>Profile last updated</strong>
                  <span>{formatDate(profile?.updated_at)}</span>
                </div>
              </div>
            </section>

            {/* Privacy information */}
            <section className="surface-card settings-card">
              <div className="settings-title">
                <Eye size={19} />
                <div>
                  <h3>Privacy & sharing</h3>
                  <p>How contribution information is handled</p>
                </div>
              </div>

              <div className="setting-row">
                <div>
                  <strong>Evidence visibility</strong>
                  <span>
                    Evidence references are not automatically public.
                  </span>
                </div>

                <span className="privacy-state">
                  <LockKeyhole size={14} />
                  Restricted
                </span>
              </div>

              <div className="setting-row">
                <div>
                  <strong>Public verification</strong>
                  <span>
                    Only expose approved information through a properly
                    configured verification endpoint.
                  </span>
                </div>

                <span className="privacy-state">
                  <Shield size={14} />
                  Controlled
                </span>
              </div>
            </section>

            {/* Account security */}
            <section className="surface-card settings-card">
              <div className="settings-title">
                <Shield size={19} />
                <div>
                  <h3>Account security</h3>
                  <p>Workspace access and data protection</p>
                </div>
              </div>

              <div className="setting-row">
                <div>
                  <strong>Authentication</strong>
                  <span>
                    Your account is managed through Supabase Auth.
                  </span>
                </div>

                <span className="privacy-state">
                  <LockKeyhole size={14} />
                  Enabled
                </span>
              </div>

              <div className="setting-row">
                <div>
                  <strong>Role-based access</strong>
                  <span>
                    Your permissions are determined by your database profile.
                  </span>
                </div>

                <span className="privacy-state">
                  <Shield size={14} />
                  {roleLabels[currentRole] || currentRole}
                </span>
              </div>
            </section>
          </div>

          {/* Security sidebar */}
          <aside className="settings-aside">
            <div className="surface-card security-card">
              <div className="security-badge">
                <Shield size={23} />
              </div>

              <h3>Your information stays yours.</h3>

              <p>
                VolunteerProof separates private contribution evidence
                from information intended for public verification.
              </p>

              <ul>
                <li>
                  <LockKeyhole size={15} />
                  Private evidence by default
                </li>

                <li>
                  <Shield size={15} />
                  Role-based permissions
                </li>

                <li>
                  <Database size={15} />
                  Supabase database storage
                </li>
              </ul>
            </div>

            <button
              className="button button-danger-outline signout-button"
              onClick={onSignOut}
            >
              <LogOut size={17} />
              Sign out
              <ChevronRight size={16} />
            </button>
          </aside>
        </div>
      )}
    </motion.div>
  )
}

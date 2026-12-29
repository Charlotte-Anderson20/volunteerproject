
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  HeartHandshake,
  ShieldCheck,
  LockKeyhole,
  CheckCircle2
} from 'lucide-react'

import { supabase } from '../lib/supabase'

export default function AcceptInvitation() {
  const navigate = useNavigate()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    let active = true

    const initialize = async () => {
      if (!supabase) {
        setMessage('Supabase is not configured.')
        return
      }

      // Default Supabase invitation links establish a session
      // through the URL hash automatically.
      const { data, error } = await supabase.auth.getSession()

      if (!active) return

      if (error || !data.session) {
        setMessage(
          'Invitation link is invalid, expired, or already used. Please request a new invitation.'
        )
        return
      }

      // Check that this is an invited account.
      const user = data.session.user

      const { data: profile, error: profileError } =
        await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single()

      if (!active) return

      if (profileError || profile?.role !== 'reviewer') {
        setMessage(
          'This account does not have a valid reviewer invitation.'
        )
        return
      }

      setReady(true)
    }

    initialize()

    return () => {
      active = false
    }
  }, [])

  const activate = async (e) => {
    e.preventDefault()
    setMessage('')

    if (password.length < 8) {
      setMessage('Password must contain at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setMessage('Passwords do not match.')
      return
    }

    setBusy(true)

    try {
      const { data, error } = await supabase.auth.updateUser({
        password
      })

      if (error) throw error

      if (!data.user) {
        throw new Error('Account activation failed.')
      }

      setSuccess(true)
      setMessage('Your reviewer account is now activated.')

    } catch (err) {
      setMessage(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (success) {
    return (
      <div className="auth-page">
        <div className="auth-form-side">
          <div className="auth-form">
            <CheckCircle2
              size={48}
              color="green"
            />

            <h2>Account activated!</h2>

            <p>
              Your VolunteerProof reviewer account
              is ready.
            </p>

            <button
              className="button button-primary"
              onClick={() => navigate('/', { replace: true })}
            >
              Enter reviewer workspace
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-page">
      <div className="auth-visual">
        <div className="auth-brand">
          <div className="brand-mark">
            <HeartHandshake size={22} />
          </div>
          <strong>VolunteerProof</strong>
        </div>

        <div className="auth-visual-content">
          <div className="auth-eyebrow">
            <ShieldCheck size={16} />
            REVIEWER INVITATION
          </div>

          <h1>
            Welcome to
            <br />
            <em>VolunteerProof.</em>
          </h1>

          <p>
            Activate your reviewer account and help
            build trusted volunteer contribution records.
          </p>
        </div>
      </div>

      <div className="auth-form-side">
        <form
          className="auth-form"
          onSubmit={activate}
        >
          <div className="auth-form-heading">
            <span className="eyebrow">
              ACCOUNT ACTIVATION
            </span>

            <h2>Set your password</h2>

            <p>
              Create a password to access your reviewer workspace.
            </p>
          </div>

          {ready && (
            <>
              <label className="field">
                New password

                <div className="input-icon">
                  <LockKeyhole size={17} />

                  <input
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                  />
                </div>
              </label>

              <label className="field">
                Confirm password

                <div className="input-icon">
                  <LockKeyhole size={17} />

                  <input
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Enter password again"
                  />
                </div>
              </label>

              {message && (
                <div className="auth-message">
                  {message}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="button button-primary auth-submit"
              >
                {busy ? 'Activating...' : 'Activate account'}
              </button>
            </>
          )}

          {!ready && message && (
            <div className="auth-message">
              {message}
            </div>
          )}
        </form>
      </div>
    </div>
  )
}

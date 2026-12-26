import { useState } from "react";
import {
  HeartHandshake,
  ShieldCheck,
  Mail,
  LockKeyhole,
  ArrowRight,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";

export default function Auth({ onSignedIn }) {
  const [mode, setMode] = useState("signin"),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [name, setName] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  
const submit = async (e) => {
  e.preventDefault();
  setBusy(true);
  setMessage('');

  try {
    if (!supabase) {
      setMessage('Demo mode is active. Configure Supabase first.');
      return;
    }

    if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
            role: 'volunteer'
          }
        }
      });

      if (error) throw error;

      if (data.session && data.user) {
        onSignedIn(data.user);
        setMessage('Account created successfully.');
      } else {
        setMessage(
          'Account created! Please verify your email, then sign in.'
        );
      }
    } else {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email,
          password
        });

      if (error) throw error;

      if (!data.session || !data.user) {
        throw new Error('Authentication session was not created.');
      }

      onSignedIn(data.user);
    }
  } catch (err) {
    setMessage(err.message);
  } finally {
    setBusy(false);
  }
};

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
            <ShieldCheck size={16} /> TRUST BUILT ON REAL CONTRIBUTIONS
          </div>
          <h1>
            Make the good
            <br />
            you do <em>count.</em>
          </h1>
          <p>
            A clear, trusted record of your volunteer work — reviewed by the
            people who know it best.
          </p>
          <div className="auth-quote">
            <div className="quote-stars">✳ ✳ ✳</div>
            <strong>“Proof of impact, not just participation.”</strong>
            <span>VolunteerProof · Contribution verification</span>
          </div>
        </div>
        <div className="auth-visual-foot">
          Your effort matters. Your evidence stays yours.
        </div>
      </div>
      <div className="auth-form-side">
        <form className="auth-form" onSubmit={submit}>
          <div className="auth-form-heading">
            <span className="eyebrow">
              {mode === "signin" ? "WELCOME BACK" : "GET STARTED"}
            </span>
            <h2>
              {mode === "signin"
                ? "Sign in to your workspace"
                : "Create your account"}
            </h2>
            <p>
              {mode === "signin"
                ? "Continue building your verified contribution record."
                : "Start recording your volunteer contributions."}
            </p>
          </div>
          {mode === "signup" && (
            <label className="field">
              Full name
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </label>
          )}
          <label className="field">
            Email address
            <div className="input-icon">
              <Mail size={17} />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.org"
              />
            </div>
          </label>
          <label className="field">
            Password
            <div className="input-icon">
              <LockKeyhole size={17} />
              <input
                type="password"
                required
                minLength="8"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
              />
            </div>
          </label>
          {message && <div className="auth-message">{message}</div>}
          <button disabled={busy} className="button button-primary auth-submit">
            {busy
              ? "Please wait..."
              : mode === "signin"
              ? "Sign in"
              : "Create account"}{" "}
            <ArrowRight size={17} />
          </button>
          <p className="auth-switch">
            {mode === "signin"
              ? "New to VolunteerProof?"
              : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => {
                setMode(mode === "signin" ? "signup" : "signin");
                setMessage("");
              }}
            >
              {mode === "signin" ? "Create an account" : "Sign in"}
            </button>
          </p>
          <div className="auth-secure">
            <ShieldCheck size={15} /> Your information is protected by secure
            authentication.
          </div>
          {!isSupabaseConfigured && (
            <p className="demo-hint">
              Supabase is not configured yet. See README to connect your
              project.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

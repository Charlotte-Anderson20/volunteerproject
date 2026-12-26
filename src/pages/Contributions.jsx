import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Plus, Search, SlidersHorizontal, CalendarDays, Clock3,
  FileText, ExternalLink, X, CheckCircle2, RefreshCw
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import Modal from '../components/Modal'
import StatusBadge from '../components/StatusBadge'

const emptyForm = {
  title: '',
  organization: '',
  category: 'Community',
  date: new Date().toISOString().slice(0, 10),
  hours: '',
  description: '',
  evidence: '',
  consent: false
}

export default function Contributions() {
  const [tasks, setTasks] = useState([])
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')

  const fetchTasks = useCallback(async () => {
    setLoading(true)

    try {
      const { data: { user }, error: authError } =
        await supabase.auth.getUser()

      if (authError) throw authError
      if (!user) throw new Error('Please sign in to view contributions.')

      const { data, error } = await supabase
        .from('contributions')
        .select('*')
        .eq('volunteer_id', user.id)
        .order('created_at', { ascending: false })

      if (error) throw error

      setTasks(data || [])
    } catch (error) {
      setNotice(error.message || 'Unable to load contributions.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTasks()
  }, [fetchTasks])

  const filtered = useMemo(() => {
    return tasks.filter(task => {
      const matchesStatus =
        filter === 'all' || task.status === filter

      const matchesSearch =
        `${task.title} ${task.organization || ''}`
          .toLowerCase()
          .includes(search.toLowerCase())

      return matchesStatus && matchesSearch
    })
  }, [tasks, filter, search])

  const submit = async e => {
    e.preventDefault()

    if (!form.consent) return

    setBusy(true)
    setNotice('')

    try {
      const { data: { user }, error: authError } =
        await supabase.auth.getUser()

      if (authError) throw authError
      if (!user) throw new Error('Please sign in first.')

      const { error } = await supabase
      .from('contributions')
      .insert({
        volunteer_id: user.id,
        title: form.title,
        organization: form.organization,
        category: form.category,
        date: form.date,
        hours: Number(form.hours),
        description: form.description,
        evidence: form.evidence || null,
        consent: form.consent,
        status: 'pending'
      })

    if (error) throw error

      setForm(emptyForm)
      setOpen(false)
      setNotice('Contribution successfully submitted.')

      await fetchTasks()
    } catch (error) {
      setNotice(error.message || 'Could not save contribution.')
    } finally {
      setBusy(false)
    }
  }

  
const makeShare = async (task) => {
  try {
    setNotice('');

    // 1. Get the authenticated user
    const {
      data: { user },
      error: authError
    } = await supabase.auth.getUser();

    if (authError) throw authError;

    if (!user) {
      throw new Error('Please sign in to create a verification link.');
    }

    // 2. Check contribution ownership
    console.log('AUTH USER:', user.id);
    console.log('CONTRIBUTION OWNER:', task.volunteer_id);
    console.log('CONTRIBUTION:', task);

    if (task.volunteer_id !== user.id) {
      throw new Error('You can only share your own contributions.');
    }

    // 3. Check approval and consent
    if (task.status !== 'approved' || !task.consent) {
      throw new Error(
        'Only approved contributions with consent can be shared.'
      );
    }

    // 4. Create verification link
    const { data, error } = await supabase
      .from('verification_links')
      .insert({
        contribution_id: task.id,
        created_by: user.id
      })
      .select('token')
      .single();

    if (error) throw error;

    // 5. Generate public verification URL
    const url =
      `${window.location.origin}/verify/${data.token}`;

    // 6. Copy URL
    await navigator.clipboard.writeText(url);

    setNotice('Verification link copied successfully!');

  } catch (error) {
    console.error('VERIFICATION LINK ERROR:', error);
    setNotice(error.message || 'Unable to create share link.');
  }
};


  return (
    <motion.div
      className="page-content"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <div className="page-heading">
        <div>
          <div className="eyebrow">YOUR CONTRIBUTION RECORD</div>
          <h1>Contributions</h1>
          <p>Capture what you did, attach evidence, and request verification.</p>
        </div>

        <button
          className="button button-primary"
          onClick={() => setOpen(true)}
        >
          <Plus size={18} /> Add contribution
        </button>
      </div>

      {notice && (
        <div className="inline-notice">
          <CheckCircle2 size={17} />
          {notice}
          <button onClick={() => setNotice('')} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="toolbar">
        <div className="search-field">
          <Search size={17} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search contributions..."
          />
        </div>

        <div className="filter-select">
          <SlidersHorizontal size={16} />
          <select
            value={filter}
            onChange={e => setFilter(e.target.value)}
            aria-label="Filter contributions"
          >
            <option value="all">All statuses</option>
            <option value="approved">Approved</option>
            <option value="pending">In review</option>
            <option value="needs_changes">Needs changes</option>
          </select>
        </div>

        <button
          className="small-action"
          onClick={fetchTasks}
          disabled={loading}
        >
          <RefreshCw size={15} /> Refresh
        </button>

        <span className="result-count">{filtered.length} records</span>
      </div>

      {loading ? (
        <div className="empty-panel">
          <p>Loading database records...</p>
        </div>
      ) : (
        <>
          <div className="contribution-cards">
            {filtered.map((t, i) => (
              <motion.article
                className="contribution-card"
                key={t.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <div className="contribution-card-top">
                  <span className="category-tag">{t.category}</span>
                  <StatusBadge status={t.status} />
                </div>

                <h3>{t.title}</h3>
                <p className="org-name">{t.organization}</p>
                <p className="contribution-description">{t.description}</p>

                <div className="contribution-meta">
                  <span>
                    <CalendarDays size={15} />
                    {t.date}
                  </span>
                  <span>
                    <Clock3 size={15} />
                    {t.hours} hours
                  </span>
                  <span>
                    <FileText size={15} />
                    {t.evidence || 'No evidence note'}
                  </span>
                </div>

                {t.status === 'needs_changes' && (
                  <div className="review-feedback">
                    Supervisor feedback: {t.reviewer_note || 'No feedback provided yet.'}
                  </div>
                )}

                <div className="contribution-card-bottom">
                  <span className="reviewed-by">
                    {t.status === 'approved' ? 'Reviewed by' : 'Assigned reviewer'}
                    {' · '}
                    {t.reviewer_id ? 'Assigned reviewer' : 'Not assigned'}
                  </span>

                  {t.status === 'approved' && t.consent && (
                    <button
                      className="small-action"
                      onClick={() => makeShare(t)}
                    >
                      <ExternalLink size={15} /> Share proof
                    </button>
                  )}
                </div>
              </motion.article>
            ))}
          </div>

          {!filtered.length && (
            <div className="empty-panel">
              <div><Search size={22} /></div>
              <h3>No contributions found</h3>
              <p>Your database currently has no matching records.</p>
            </div>
          )}
        </>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Record a contribution"
        wide
      >
        <form className="form-grid" onSubmit={submit}>
          <label className="field field-span">
            Contribution title
            <input
              required
              minLength="4"
              maxLength="120"
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
            />
          </label>

          <label className="field">
            Organization
            <input
              required
              value={form.organization}
              onChange={e => setForm({ ...form, organization: e.target.value })}
            />
          </label>

          <label className="field">
            Category
            <select
              value={form.category}
              onChange={e => setForm({ ...form, category: e.target.value })}
            >
              <option>Community</option>
              <option>Environment</option>
              <option>Education</option>
              <option>Health</option>
              <option>Other</option>
            </select>
          </label>

          <label className="field">
            Date completed
            <input
              type="date"
              required
              value={form.date}
              onChange={e => setForm({ ...form, date: e.target.value })}
            />
          </label>

          <label className="field">
            Hours contributed
            <input
              type="number"
              required
              min="0.25"
              max="1000"
              step="0.25"
              value={form.hours}
              onChange={e => setForm({ ...form, hours: e.target.value })}
            />
          </label>

          <label className="field field-span">
            What did you do?
            <textarea
              required
              minLength="12"
              maxLength="1200"
              rows="3"
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
            />
          </label>

          <label className="field field-span">
            Evidence reference
            <input
              value={form.evidence}
              onChange={e => setForm({ ...form, evidence: e.target.value })}
            />
          </label>

          <div className="consent-box field-span">
            <label className="check-label">
              <input
                type="checkbox"
                checked={form.consent}
                onChange={e => setForm({ ...form, consent: e.target.checked })}
              />
              <span>
                <strong>I consent to recording this contribution.</strong>
                <small>
                  I confirm this information may be reviewed by the named
                  organization. Evidence is private by default.
                </small>
              </span>
            </label>
          </div>

          <div className="form-actions field-span">
            <button
              type="button"
              className="button button-quiet"
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>

            <button
              disabled={busy || !form.consent}
              className="button button-primary"
              type="submit"
            >
              {busy ? 'Submitting...' : 'Submit for review'}
            </button>
          </div>
        </form>
      </Modal>
    </motion.div>
  )
}
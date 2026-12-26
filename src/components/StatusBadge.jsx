const labels = { approved: 'Approved', pending: 'In review', needs_changes: 'Needs changes', revoked: 'Revoked', draft: 'Draft' }
export default function StatusBadge({ status }) {
  return <span className={`status-badge status-${status}`}>{labels[status] || status}</span>
}

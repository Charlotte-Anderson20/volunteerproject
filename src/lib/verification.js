export function publicContributionFields(task) {
  return {
    title: task.title,
    organization: task.organization,
    category: task.category,
    date: task.date,
    hours: task.hours,
    status: task.status,
    description: task.description
  }
}

export function isShareableContribution(task) {
  return task.status === 'approved' && task.consent === true
}

export function formatHours(value) {
  const n = Number(value)
  if (!Number.isFinite(n) || n < 0) return '0'
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}

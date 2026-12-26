export const demoUser = {
  id: 'demo-volunteer',
  email: 'alex@example.org',
  user_metadata: { full_name: 'Alex Morgan', role: 'volunteer' }
}

export const initialTasks = [
  { id: 't1', title: 'Community garden restoration', organization: 'Green Neighbourhoods', category: 'Environment', date: '2025-02-18', hours: 4, status: 'approved', description: 'Prepared planting beds and helped restore the shared garden.', evidence: 'Garden restoration photos', reviewer: 'Maya Chen' },
  { id: 't2', title: 'Weekend food bank support', organization: 'City Food Collective', category: 'Community', date: '2025-02-22', hours: 3, status: 'pending', description: 'Sorted donated groceries and prepared family food parcels.', evidence: 'Shift confirmation', reviewer: 'Jordan Lee' },
  { id: 't3', title: 'Digital skills workshop', organization: 'Open Learning Hub', category: 'Education', date: '2025-02-26', hours: 2.5, status: 'needs_changes', description: 'Supported participants with basic computer and internet skills.', evidence: 'Workshop attendance note', reviewer: 'Maya Chen' }
]

export const initialAudit = [
  { id: 'a1', action: 'Contribution approved', detail: 'Community garden restoration', actor: 'Maya Chen', time: 'Today · 10:42 AM', type: 'success' },
  { id: 'a2', action: 'Evidence submitted', detail: 'Weekend food bank support', actor: 'Alex Morgan', time: 'Yesterday · 3:18 PM', type: 'info' },
  { id: 'a3', action: 'Share link created', detail: 'Volunteer profile verification', actor: 'Alex Morgan', time: 'Feb 20 · 11:06 AM', type: 'info' }
]

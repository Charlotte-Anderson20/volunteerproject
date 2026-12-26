import { describe, it, expect } from 'vitest'
import { formatHours, isShareableContribution, publicContributionFields } from './verification'

describe('verification helpers', () => {
  it('formats whole and fractional hours safely', () => {
    expect(formatHours(4)).toBe('4')
    expect(formatHours(2.5)).toBe('2.5')
    expect(formatHours(-1)).toBe('0')
  })

  it('only shares approved contributions with consent', () => {
    expect(isShareableContribution({ status: 'approved', consent: true })).toBe(true)
    expect(isShareableContribution({ status: 'pending', consent: true })).toBe(false)
    expect(isShareableContribution({ status: 'approved', consent: false })).toBe(false)
  })

  it('exposes only the approved public fields', () => {
    const result = publicContributionFields({
      title: 'Park clean-up', organization: 'City', category: 'Community',
      date: '2025-01-01', hours: 2, status: 'approved', description: 'Cleaned the park',
      email: 'private@example.org', internal_notes: 'Private note', evidence_url: 'secret'
    })
    expect(Object.keys(result)).toEqual(['title', 'organization', 'category', 'date', 'hours', 'status', 'description'])
    expect(result.email).toBeUndefined()
    expect(result.evidence_url).toBeUndefined()
  })
})

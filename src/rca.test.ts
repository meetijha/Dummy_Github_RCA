import { describe, expect, it } from 'vitest'
import { buildRcaEvent, subtotalFor } from './rca'

describe('RCA utilities', () => {
  it('builds a correlation event with deployment metadata', () => {
    const event = buildRcaEvent('checkout_started', 'regression', 'abc123', 'development', { itemCount: 2 })
    expect(event.app).toBe('haven-storefront-demo')
    expect(event.commitSha).toBe('abc123')
    expect(event.variation).toBe('regression')
    expect(event.itemCount).toBe(2)
  })

  it('calculates cart subtotals', () => {
    expect(subtotalFor([{ price: 89, quantity: 2 }, { price: 35, quantity: 1 }])).toBe(213)
  })
})

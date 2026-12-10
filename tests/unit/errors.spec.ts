import { describe, expect, it } from 'vitest'
import { AppError, toAppError, unwrap } from '@/services/api/errors'

describe('toAppError', () => {
  it('keeps backend error codes raised in message, with hint and details', () => {
    const e = toAppError({ message: 'DUPLICATE_LEAD_WARNING', details: '{"total":2,"leads":[]}' })
    expect(e.code).toBe('DUPLICATE_LEAD_WARNING')
    expect(e.detailsJson<{ total: number }>()?.total).toBe(2)
  })

  it.each([
    ['42501', 'FORBIDDEN'],
    ['23514', 'VALIDATION_ERROR'],
    ['23503', 'VALIDATION_ERROR'],
    ['22P02', 'VALIDATION_ERROR'],
    ['PGRST116', 'NOT_FOUND'],
    ['PGRST301', 'UNAUTHENTICATED'],
    ['XX000', 'INTERNAL_ERROR'],
  ])('maps Postgres/PostgREST code %s to %s', (code, expected) => {
    expect(toAppError({ code, message: 'raw database text' }).code).toBe(expected)
  })

  it('treats fetch failures as network errors', () => {
    expect(toAppError(new TypeError('Failed to fetch')).code).toBe('NETWORK_ERROR')
  })

  it('never exposes raw database messages', () => {
    const e = toAppError({ code: '23514', message: 'new row violates check constraint "leads_budget_chk" for value 123' })
    expect(e.message).toBe('VALIDATION_ERROR')
  })

  it('returns malformed details as null', () => {
    expect(new AppError('VALIDATION_ERROR', undefined, 'not json').detailsJson()).toBeNull()
  })
})

describe('unwrap', () => {
  it('returns data or throws the mapped error', () => {
    expect(unwrap({ data: [1], error: null })).toEqual([1])
    expect(() => unwrap({ data: null, error: { code: '42501' } })).toThrowError(expect.objectContaining({ code: 'FORBIDDEN' }))
  })
})

import { describe, expect, it } from 'vitest'
import { starterAccess } from '@/access/access'
import { antonLink } from './anton'

describe('ANTON', () => {
  it('opens the ANTON web app over HTTPS', () => {
    expect(antonLink()).toBe('https://anton.app/')
  })
  it('is off until a parent switches it on', () => {
    expect(starterAccess(8).anton.enabled).toBe(false)
  })
})

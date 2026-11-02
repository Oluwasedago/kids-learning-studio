import { describe, expect, it } from 'vitest'
import { starterAccess } from '@/access/access'
import { khanKidsLink } from './khanKids'

describe('Khan Academy Kids', () => {
  it('opens the app or the right store page for each device', () => {
    expect(khanKidsLink('android')).toBe('intent://#Intent;package=org.khankids.android;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dorg.khankids.android;end')
    expect(khanKidsLink('fire')).toContain('amazon.com/gp/mas/dl/android?p=org.khankids.android')
    expect(khanKidsLink('ipad')).toBe('https://apps.apple.com/app/id1378467217')
    expect(khanKidsLink('computer')).toMatch(/^https:\/\/learn\.khanacademy\.org\//)
  })
  it('is off until a parent switches it on', () => {
    expect(starterAccess(8).khankids.enabled).toBe(false)
    expect(starterAccess(8).maths.enabled).toBe(true)
  })
})

import type { Device } from '@/install/device'

// Khan Academy Kids: a free app from the non-profit Khan Academy (ages 2–8; reading, phonics, maths, stories in
// English; no ads, no in-app purchases). Its terms allow personal, non-commercial use, and it cannot be embedded
// in another app, so this app only opens it (or its store page, to install it). Nothing of theirs is copied.
// Off by default: parents switch it on under "What your child can use" (catalogue.ts, offByDefault).
// Package and App Store id checked 2 Nov 2026.

export const KHAN_PACKAGE = 'org.khankids.android'
const PLAY = `https://play.google.com/store/apps/details?id=${KHAN_PACKAGE}`
const APP_STORE = 'https://apps.apple.com/app/id1378467217'
const AMAZON = `https://www.amazon.com/gp/mas/dl/android?p=${KHAN_PACKAGE}`
const WEB = 'https://learn.khanacademy.org/khan-academy-kids/'

/**
 * Where a tap goes: Android opens the installed app (or Google Play when it is missing); Fire opens its Amazon
 * Appstore page (with "Open" when installed); iPad and iPhone the App Store; a computer the official page.
 * Pure (tested).
 */
export function khanKidsLink(device: Device): string {
  if (device === 'android') return `intent://#Intent;package=${KHAN_PACKAGE};S.browser_fallback_url=${encodeURIComponent(PLAY)};end`
  if (device === 'fire') return AMAZON
  if (device === 'ipad' || device === 'iphone') return APP_STORE
  return WEB
}

// ANTON: a free learning app (German school subjects, used by many German schools), with a web version that
// runs in the browser. It cannot be embedded, so this app only opens it in a new tab. Nothing of theirs is
// copied, and no class, group or school is written here: a parent joins the class group inside ANTON by hand.
// Off by default: parents switch it on under "What your child can use" (catalogue.ts, offByDefault).
// Address: the developer's own use of the web app (anton.app), Oct 2026.

export const ANTON_URL = 'https://anton.app/'

/** Where the ANTON card goes. Pure (tested). */
export const antonLink = () => ANTON_URL

/** Opens ANTON in a new tab, without giving it access to this app's window. */
export const openAnton = () => window.open(antonLink(), '_blank', 'noopener')

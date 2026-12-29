/**
 * The visitor's answer to the cookie banner, for anything besides ads that waits
 * for it. The banner itself and the ad pause live in CookieBanner.astro and
 * ConsentMode.astro, which run before any module and keep their own copy of the key.
 */
const CONSENT_KEY = "swa_consent";

/** Fired on the document when the answer is given, changed or taken back. `detail` is whether it is a yes. */
export const CONSENT_EVENT = "swa-consent";

/** No answer yet counts as a no. So does a browser that blocks site data, where reading throws. */
export function hasAccepted(): boolean {
  try { return localStorage.getItem(CONSENT_KEY) === "granted"; } catch { return false; }
}

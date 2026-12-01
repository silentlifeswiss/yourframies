/**
 * Detects embedded Meta / Instagram in-app WebViews where _blank popups,
 * heavy backdrop-blur layers, and 100vh resizing require special handling.
 */
export function isInstagramOrMetaBrowser(): boolean {
  if (typeof navigator === 'undefined') return false
  return /\b(Instagram|FBAN|FBAV|FB_IAB|FBIOS|FB4A)\b/i.test(navigator.userAgent || '')
}

export function applyInAppBrowserClass(): void {
  if (typeof document === 'undefined') return
  if (isInstagramOrMetaBrowser()) {
    document.documentElement.classList.add('is-inapp-browser')
  }
}

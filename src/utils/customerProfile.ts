export interface SavedCustomerProfile {
  fullName?: string
  email?: string
  phone?: string
  addressLine1?: string
  addressLine2?: string
  city?: string
  state?: string
  pincode?: string
  landmark?: string
  verifiedEmail?: string
  updatedAt?: string
}

export const SAVED_PROFILE_KEY = 'yourframies_saved_profile'

export function readSavedCustomerProfile(): SavedCustomerProfile {
  try {
    const raw = localStorage.getItem(SAVED_PROFILE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function saveCustomerProfile(partial: SavedCustomerProfile): SavedCustomerProfile {
  try {
    const existing = readSavedCustomerProfile()
    const next: SavedCustomerProfile = {
      ...existing,
      ...partial,
      updatedAt: new Date().toISOString(),
    }
    localStorage.setItem(SAVED_PROFILE_KEY, JSON.stringify(next))
    return next
  } catch {
    return partial
  }
}

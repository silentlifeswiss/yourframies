/**
 * Formats a numeric price into Indian Rupee currency standard.
 * e.g. 12999 => "₹12,999"
 */
export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

/**
 * Validates standard 6-digit Indian Postal PIN codes.
 */
export function isValidIndianPincode(pincode: string): boolean {
  return /^[1-9][0-9]{5}$/.test(pincode.trim())
}

/**
 * Extracts a clean up-to-10-digit Indian mobile number from user input or pasted text.
 * Strips country code (+91) or leading 0 when pasted, without shifting typed digits.
 */
export function normalizeIndianPhone(input: string): string {
  const raw = input.replace(/\D/g, '')
  if (raw.length >= 12 && raw.startsWith('91')) {
    return raw.slice(2, 12)
  }
  if (raw.length === 11 && raw.startsWith('0')) {
    return raw.slice(1, 11)
  }
  return raw.slice(0, 10)
}

/**
 * Validates 10-digit Indian mobile numbers.
 */
export function isValidIndianPhone(phone: string): boolean {
  return /^[6-9]\d{9}$/.test(normalizeIndianPhone(phone))
}

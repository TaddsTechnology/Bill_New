import { DEFAULT_BANK } from './banks'

export const MAX_ACCOUNT_DIGITS = 3

/**
 * Canonical account number: digits only, no leading zeros (keeps at least one digit).
 * "001" -> "1", "12" -> "12", "000" -> "0"
 */
export function normalizeAccountNo(input: string | number | null | undefined): string {
  const digits = String(input ?? '').replace(/\D/g, '')
  return digits.replace(/^0+(?=\d)/, '')
}

export function bankOf(bank?: string | null): string {
  return bank || DEFAULT_BANK
}

/**
 * Key that uniquely identifies a party across banks: bank + canonical account number.
 */
export function accountKey(accountNo: string | number | null | undefined, bank?: string | null): string {
  return `${bankOf(bank)}|${normalizeAccountNo(accountNo)}`
}

/**
 * Validate a freshly typed account number.
 * - Kalupur Bank: exactly 3 digits
 * - Sarangpur Bank: 1 to 3 digits
 */
export function validateAccountInput(bank: string | undefined, input: string): string | null {
  const raw = String(input ?? '').trim()
  if (!raw) return 'Account number is required'
  if (!/^\d+$/.test(raw)) return 'Account number must contain digits only'
  if (raw.length > MAX_ACCOUNT_DIGITS) return `Account number can have at most ${MAX_ACCOUNT_DIGITS} digits`
  if (bankOf(bank) === 'Kalupur Bank' && raw.length !== MAX_ACCOUNT_DIGITS) {
    return 'Kalupur Bank account number must be 3 digits'
  }
  return null
}

/**
 * Validate an already-stored canonical account number (used for auto-filled values).
 */
export function isValidStoredAccount(input: string | number | null | undefined): boolean {
  const raw = String(input ?? '').trim()
  if (!/^\d+$/.test(raw)) return false
  const norm = normalizeAccountNo(raw)
  return norm.length >= 1 && norm.length <= MAX_ACCOUNT_DIGITS
}

/**
 * Display formatting: Kalupur accounts are zero-padded to 3 digits, Sarangpur as stored.
 */
export function formatAccountNo(accountNo: string | number | null | undefined, bank?: string | null): string {
  const norm = normalizeAccountNo(accountNo)
  if (!norm) return String(accountNo ?? '')
  if (bankOf(bank) === 'Kalupur Bank') return norm.padStart(MAX_ACCOUNT_DIGITS, '0')
  return norm
}

/**
 * Check whether an entry/withdrawal belongs to a party, matching bank + canonical account.
 */
export function matchesParty(
  accountNo: string | number | null | undefined,
  bank: string | null | undefined,
  party: { account_no: string; bank?: string | null }
): boolean {
  return accountKey(accountNo, bank) === accountKey(party.account_no, party.bank)
}

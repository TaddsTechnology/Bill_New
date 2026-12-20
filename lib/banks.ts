export const BANKS = ['Kalupur Bank', 'Sarangpur Bank'] as const

export type Bank = (typeof BANKS)[number]

export const DEFAULT_BANK: Bank = 'Kalupur Bank'

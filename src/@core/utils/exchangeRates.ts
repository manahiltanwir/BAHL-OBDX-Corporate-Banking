export const getEquivalentAmount = (amount: number, rate: number | null): number | null => {
  if (rate === null || rate <= 0 || !Number.isFinite(amount) || amount <= 0) return null

  return Math.round((amount * rate + Number.EPSILON) * 100) / 100
}

export const formatRate = (rate: number | null | undefined): string => {
  if (rate === null || rate === undefined || !Number.isFinite(rate)) return '—'

  return rate.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 })
}

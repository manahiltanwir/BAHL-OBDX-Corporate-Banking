const NUMERIC_CODES: Record<string, string> = {
  USD: '840',
  EUR: '978',
  GBP: '826',
  PKR: '586',
  AED: '784',
  SAR: '682'
}

export const getCurrencyNumericCode = (currency: string): string =>
  NUMERIC_CODES[currency.trim().toUpperCase()] ?? ''

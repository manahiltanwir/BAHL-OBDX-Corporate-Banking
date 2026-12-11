// Abhi HARD CODED (dummy) rates hain. Jab exchange rate ki API mil jaye to sirf `getExchangeRate` ko
// API se badalna hai (page isi function se rate leta hai), baqi page ka code nahi badle ga.
// API sirf tab call karni hai jab transaction currency account currency se alag ho (same ho to rate 1).
//
// Rates USD ke muqable me: 1 USD = X currency.
// Kisi bhi do currencies ka rate USD ke raste nikalta hai.
const RATES_PER_USD: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  PKR: 280 // dummy, sirf PKR account ke liye
}

// 1 `from` (account currency) = kitni `to` (transaction currency). Rate na mile to null (page Review ko rok deta hai)
// Maslan getExchangeRate('USD', 'EUR') = 0.92  (1 USD = 0.92 EUR)
// Rate ko zyada digits tak rakha hai taake bari raqam me paise ka farq na aaye (screen par 6 digits tak dikhta hai)
export const getExchangeRate = (from: string, to: string): number | null => {
  const fromRate = RATES_PER_USD[String(from).trim().toUpperCase()]
  const toRate = RATES_PER_USD[String(to).trim().toUpperCase()]

  if (!fromRate || !toRate) return null
  if (fromRate === toRate) return 1

  return Math.round((toRate / fromRate) * 1e10) / 1e10
}

// Account currency ki amount ko transaction currency me badalta hai.
// `rate` = 1 account currency kitni transaction currency hai (jo page par dikhta hai).
// Maslan 50 PKR, rate 0.0035714286 (1 PKR = 0.0036 USD)  ->  50 * rate = 0.18 USD
export const getEquivalentAmount = (amount: number, rate: number | null): number | null => {
  if (rate === null || rate <= 0 || !Number.isFinite(amount) || amount <= 0) return null

  return Math.round((amount * rate + Number.EPSILON) * 100) / 100
}

// Screen par rate dikhane ke liye: kam se kam 2 aur zyada se zyada 6 decimals (0.92, 280.00, 0.003571)
export const formatRate = (rate: number | null | undefined): string => {
  if (rate === null || rate === undefined || !Number.isFinite(rate)) return '—'

  return rate.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 })
}

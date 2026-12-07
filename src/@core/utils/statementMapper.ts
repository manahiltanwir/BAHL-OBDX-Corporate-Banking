// View statement API ke Dev aur SIT responses ko ek hi shakl me badalta hai.
//
// Dev : bare array, amount signed string ("-1500"), currency numeric ISO ("586"), dates ISO, balance = remainingBalance
// SIT : { code: "200", data: [...] }, amount { amount, currency } hamesha positive + transactionType "C"/"D",
//       dates { dateString: "20261204" }, balance = runningBalance.amount, account = accountId, id nahi hota

export interface StatementRow {
  id: string
  accountNo: string
  amount: number // signed: credit +, debit -
  currency: string // 'PKR'
  remainingBalance: number | null
  postingDate: string // 'YYYY-MM-DD' ya ISO datetime
  valueDate: string
  txnDate: string
  remarks: string
  subSeqNo: string
}

const NUMERIC_CURRENCY: Record<string, string> = {
  '586': 'PKR',
  '840': 'USD',
  '784': 'AED',
  '682': 'SAR',
  '826': 'GBP',
  '978': 'EUR'
}

const toNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null

  const parsed = Number(String(value).replace(/,/g, ''))

  return Number.isFinite(parsed) ? parsed : null
}

const toText = (value: unknown) => (value === null || value === undefined ? '' : String(value).trim())

// 586 -> PKR, "PKR" -> PKR, kuch na ho -> ''
export const toCurrencyCode = (value: unknown) => {
  const text = toText(value).toUpperCase()

  return NUMERIC_CURRENCY[text] ?? (/^[A-Z]{3}$/.test(text) ? text : '')
}

// { dateString: '20261204' } | '20261204' | '20010806000000' | '2026-07-08T10:15:30.000Z' -> 'YYYY-MM-DD' ya ISO
export const toStatementDate = (value: any): string => {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : value.toISOString()

  const raw = toText(value && typeof value === 'object' ? value.dateString : value)

  if (/^\d{8}(\d{6})?$/.test(raw)) return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`

  return raw
}

// Sirf date ho (SIT) to sirf date dikhao, time ho (dev) to time bhi. UTC taake din aage peeche na ho
export const formatStatementDate = (value?: string) => {
  if (!value) return '-'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '-'

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
  }

  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  })
}

export const toStatementRow = (raw: any, index: number): StatementRow => {
  const amountSource = raw?.amount && typeof raw.amount === 'object' ? raw.amount.amount : raw?.amount
  const amountValue = toNumber(amountSource) ?? 0
  const type = toText(raw?.transactionType).toUpperCase()

  // SIT: amount positive aata hai, debit/credit transactionType se. Dev: amount khud signed hai
  const amount = type === 'D' ? -Math.abs(amountValue) : type === 'C' ? Math.abs(amountValue) : amountValue

  const accountNo = toText(raw?.accountNo ?? raw?.accountId)
  const postingDate = toStatementDate(raw?.postingDate)
  const subSeqNo = toText(raw?.subSeqNo ?? raw?.subSequenceNumber)

  return {
    // SIT me id nahi aati, key unique rakhne ke liye index shamil
    id: raw?.id !== undefined && raw?.id !== null ? String(raw.id) : `${accountNo}-${postingDate}-${subSeqNo}-${index}`,
    accountNo,
    amount,
    currency: toCurrencyCode(raw?.currency ?? raw?.amount?.currency ?? raw?.runningBalance?.currency),
    remainingBalance: toNumber(raw?.remainingBalance ?? raw?.runningBalance?.amount),
    postingDate,
    valueDate: toStatementDate(raw?.valueDate),
    txnDate: toStatementDate(raw?.txnDate ?? raw?.transactionDate),
    remarks: toText(raw?.remarks),
    subSeqNo
  }
}

// Dono shapes se rows nikalta hai. ok=false to message user ko dikhane ke liye
export const parseStatementResponse = (body: any): { ok: boolean; rows: StatementRow[]; message: string } => {
  const list = Array.isArray(body) ? body : Array.isArray(body?.data) ? body.data : null
  const code = Array.isArray(body) ? undefined : body?.code ?? body?.status
  const hasNumericCode = code !== undefined && code !== null && code !== '' && Number.isFinite(Number(code))

  if (!list || (hasNumericCode && Number(code) !== 200)) {
    return { ok: false, rows: [], message: toText(body?.message) || 'Statement not found' }
  }

  return { ok: true, rows: list.map(toStatementRow), message: toText(body?.message) }
}

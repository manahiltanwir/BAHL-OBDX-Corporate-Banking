import httpService from 'src/services/httpService'
import { AccountDetails, CasaReadRequest } from 'src/types/apps/accountDetails'

// "0.00" / "0.000" / 12 / null -> number | null
const toNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null

  const parsed = Number(String(value).replace(/,/g, ''))

  return Number.isFinite(parsed) ? parsed : null
}

const toText = (value: unknown) => (value === null || value === undefined ? '' : String(value).trim())

const fromDictionary = (raw: any, name: string) =>
  Array.isArray(raw?.dictionaryArray) ? raw.dictionaryArray.find((item: any) => item?.name === name)?.value : undefined

// SIT: seedha object. Dev: { data: [ {...} ], status, message }. Dono se record nikalta hai
export const extractCasaRecord = (body: any) => {
  const data = body?.data
  const raw = Array.isArray(data) ? data[0] : data && typeof data === 'object' ? data : body

  return raw && typeof raw === 'object' && (raw.accountNumber || raw.accountId) ? raw : null
}

// Dev me body.status = 200 (number) hota hai, SIT me body.status nahi hota. Dhyan: SIT ke read response me
// body.status = "ACTIVE" (account ka status) hota hai, wo API ka status nahi, is liye sirf numeric ko dekhte hain
export const isCasaBodyOk = (body: any) => {
  const code = body?.status ?? body?.code

  if (code === undefined || code === null || code === '' || !Number.isFinite(Number(code))) return true

  return Number(code) === 200
}

export const toAccountDetails = (raw: any): AccountDetails => ({
  accountNumber: toText(raw?.accountNumber ?? raw?.accountId),
  iban: toText(raw?.iban ?? raw?.IBAN ?? fromDictionary(raw, 'IBAN')),
  accountTitle: toText(raw?.accountTitle ?? raw?.accountDisplayName),
  accountType: toText(raw?.accountType),
  status: toText(raw?.accountStatus ?? raw?.status),
  currency: toText(raw?.currency ?? raw?.availableBalance?.currency ?? raw?.currentBalance?.currency),
  partyId: toText(raw?.partyId),
  createdDate: toText(raw?.createdDate),
  // Sirf read API (SIT) me naam ke saath aata hai, e.g. "1001-KARACHI MAIN"
  branch: toText(raw?.branchId),
  balance: toNumber(raw?.balance),
  availableBalance: toNumber(raw?.availableBalance?.amount),
  currentBalance: toNumber(raw?.currentBalance?.amount),
  unclearFund: toNumber(raw?.unclearFund?.amount),
  fundsAdvanceLimit: toNumber(raw?.fundsAdvanceLimit?.amount),
  averageBalance: toNumber(raw?.averageBalance?.amount),
  lienAmount: toNumber(raw?.lienAmount?.amount)
})

export const getCasaAccountDetails = (payload: CasaReadRequest) =>
  httpService.post<any>('/account-service/api/casa/read', payload)

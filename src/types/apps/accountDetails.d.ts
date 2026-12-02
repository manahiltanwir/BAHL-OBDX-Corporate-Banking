export interface CasaReadRequest {
  userId: string
  accountNo: string
}

// Dev aur SIT ke alag alag responses ka ek hi shakl. Jo cheez response me na ho wo null / '' rehti hai
export interface AccountDetails {
  accountNumber: string
  iban: string
  accountTitle: string
  accountType: string
  status: string
  currency: string
  partyId: string
  createdDate: string
  branch: string
  balance: number | null
  availableBalance: number | null
  currentBalance: number | null
  unclearFund: number | null
  fundsAdvanceLimit: number | null
  averageBalance: number | null
  lienAmount: number | null
}

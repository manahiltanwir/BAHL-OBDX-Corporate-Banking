export interface InqOfttPayment {
  paymentId: string
  fromAccountNumber: string
  fromAccountTitle: string
  referenceNumber: string | null
  requestYear: number | string | null
  txnAmount: number
  txnCurrency: string
  createdAt: string
}

export interface InqOfttListResponse {
  status: string
  message: string
  data: InqOfttPayment[] | null
}

export interface InqOfttInquiryPayload {
  accountNumber: string
  requestYear: number
  requestNumber: string
}

export interface InqOfttDetail {
  status: string | null 
  branchName: string | null
  requestNumber: string | null
  requestDate: string | null
  accountTitle: string | null
  currencyName: string | null
  frxRequestInstrumentAmount: string | null
  frxRequestExchangeRate: string | null
  documentNumber: string | null
  documentYear: string | null
  cpuStatus: string | null
  rejectReason: string | null
}

export interface InqOfttInquiryResponse {
  status?: string
  message?: string
  data: {
    forexInstrumentDetailsList: InqOfttDetail[] | null
  } | null
}
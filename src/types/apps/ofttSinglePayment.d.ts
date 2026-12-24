export interface OfttGeneratePaymentIdResponse {
  status: number
  message: string
  data: string 
}

export interface OfttAttachmentPayload {
  paymentId: string
  fileName: string
  document: string 
}

export interface OfttAttachmentResponse {
  attachmentId: number
  paymentId: string
  fileName: string
  message: string
}

export interface OfttUploadedAttachment {
  attachmentId: number
  fileName: string
}

export interface OfttAttachmentDeleteResponse {
  status: number
  message: string
  attachmentId: number
}

export interface OfttSinglePaymentPayload {
  paymentId: string
  fromAccountNumber: string
  fromAccountTitle: string
  fromAccountCurrencyCode: string 
  fromAccountCurrency: string 
  txnAmount: number 
  remarks: string
  txnCurrency: string 
  txnCurrencyCode: string 
  convertedAmount: number 
  exchangeRate: number
}

export interface OfttSinglePaymentResult extends OfttSinglePaymentPayload {
  createdAt: string
  createdBy: string
  partyId: string
  status: string | null
  updatedAt: string | null
  updatedBy: string | null
  userId: string
}

export interface OfttSinglePaymentResponse {
  status: string 
  message: string
  data: OfttSinglePaymentResult | null
}

export interface OfttCurrencyExchangePayload {
  currencyCode: number 
}

export interface OfttCurrencyExchangeResponse {
  status: string 
  message: string
  data: {
    forexCurrencyExchangeRates: {
      spotSelRate: number
      spotBuyRate: number
      currencyPostDate: string
    }[]
  } | null
}
// 1. generatepaymentid
export interface OfttGeneratePaymentIdResponse {
  status: number
  message: string
  data: string // payment ID
}

// 2. attachment (upload)
export interface OfttAttachmentPayload {
  paymentId: string
  accountNumber: string | null // account LOV se select ki ho to wohi, warna null
  fileName: string
  document: string // data:image/jpeg;base64,...
}

export interface OfttAttachmentResponse {
  attachmentId: number
  paymentId: string
  fileName: string
  message: string
}

// Upload ho chuki attachment (list me dikhane aur delete ke liye)
export interface OfttUploadedAttachment {
  attachmentId: number
  fileName: string
}

// 3. attachment (delete)
export interface OfttAttachmentDeleteResponse {
  status: number
  message: string
  attachmentId: number
}

// 4. paymentv2 (final)
export interface OfttSinglePaymentPayload {
  paymentId: string
  fromAccountNumber: string
  fromAccountTitle: string
  fromAccountCurrencyCode: string // account ki currency
  txnAmount: number // user ne account ki currency me jo amount likhi
  remarks: string
  txnCurrencyCode: string // LOV se chuni hui currency
  convertedAmount: number // equivalent amount (txnCurrencyCode me)
  exchangeRate: number
}

export interface OfttSinglePaymentRequest extends OfttSinglePaymentPayload {
  externalReferenceNo: string
}

export interface OfttSinglePaymentResult extends OfttSinglePaymentRequest {
  createdAt: string
  createdBy: string
  partyId: string
  status: string | null
  updatedAt: string | null
  updatedBy: string | null
  userId: string
}

export interface OfttSinglePaymentResponse {
  status: string // "SUCCESS"
  message: string
  data: OfttSinglePaymentResult | null
}

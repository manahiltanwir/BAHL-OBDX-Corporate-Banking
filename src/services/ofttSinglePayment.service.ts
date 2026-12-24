import httpService from 'src/services/httpService'
import {
  OfttGeneratePaymentIdResponse,
  OfttAttachmentPayload,
  OfttAttachmentResponse,
  OfttAttachmentDeleteResponse,
  OfttSinglePaymentPayload,
  OfttSinglePaymentResponse,
  OfttCurrencyExchangePayload,
  OfttCurrencyExchangeResponse
} from 'src/types/apps/ofttSinglePayment'

const BASE_URL = '/oftt-service/api/oftt-payment'

// 1. Page khulte hi: Payment ID
export const generateOfttPaymentId = () =>
  httpService.post<OfttGeneratePaymentIdResponse>(`${BASE_URL}/generatepaymentid`)

// 2. Har file par: upload
export const uploadOfttAttachment = (payload: OfttAttachmentPayload) =>
  httpService.post<OfttAttachmentResponse>(`${BASE_URL}/attachment`, payload)

// 3. File hatane par: delete
export const deleteOfttAttachment = (attachmentId: number) =>
  httpService.delete<OfttAttachmentDeleteResponse>(`${BASE_URL}/attachment/${attachmentId}`)

// 4. Confirm & Transfer
export const createOfttSinglePayment = (payload: OfttSinglePaymentPayload) =>
  httpService.post<OfttSinglePaymentResponse>(`${BASE_URL}/paymentv2`, payload)

// Transaction currency ka rate
export const getOfttCurrencyExchange = (payload: OfttCurrencyExchangePayload) =>
  httpService.post<OfttCurrencyExchangeResponse>(`${BASE_URL}/currencyexchange`, payload)
import httpService from 'src/services/httpService'
import {
  OfttGeneratePaymentIdResponse,
  OfttAttachmentPayload,
  OfttAttachmentResponse,
  OfttAttachmentDeleteResponse,
  OfttSinglePaymentPayload,
  OfttSinglePaymentRequest,
  OfttSinglePaymentResponse
} from 'src/types/apps/ofttSinglePayment'

// TODO: Future me externalReferenceNo request me nahi jaye ga. Tab sirf ye function aur niche request me iska use hata dein.
const generateExternalReferenceNo = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let suffix = ''

  for (let i = 0; i < 6; i++) suffix += chars.charAt(Math.floor(Math.random() * chars.length))

  return `EXT${suffix}`
}

export const generateOfttPaymentId = () =>
  httpService.post<OfttGeneratePaymentIdResponse>('/oftt-service/api/oftt-payment/generatepaymentid')

export const uploadOfttAttachment = (payload: OfttAttachmentPayload) =>
  httpService.post<OfttAttachmentResponse>('/oftt-service/api/oftt-payment/attachment', payload)

export const deleteOfttAttachment = (attachmentId: number) =>
  httpService.delete<OfttAttachmentDeleteResponse>(`/oftt-service/api/oftt-payment/attachment/${attachmentId}`)

export const createOfttSinglePayment = (payload: OfttSinglePaymentPayload) => {
  const request: OfttSinglePaymentRequest = { ...payload, externalReferenceNo: generateExternalReferenceNo() }

  return httpService.post<OfttSinglePaymentResponse>('/oftt-service/api/oftt-payment/paymentv2', request)
}

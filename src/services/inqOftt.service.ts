import requests from 'src/services/httpService'
import { InqOfttListResponse,InqOfttInquiryPayload, InqOfttInquiryResponse } from 'src/types/apps/inqOftt'

const BASE_URL = '/oftt-service/api/oftt-payment'

export const getInqOfttList = () => requests.get<InqOfttListResponse>(`${BASE_URL}/singleofttlist`)

export const getInqOfttDetail = (payload: InqOfttInquiryPayload) =>
  requests.post<InqOfttInquiryResponse>(`${BASE_URL}/singleofttinquiry`, payload)
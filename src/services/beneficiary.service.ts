import requests from 'src/services/httpService'
import { AxiosResponse } from 'axios'
import { CreateBeneficiaryPayload } from 'src/types/apps/beneficiary'

const Services = {
  getBeneficiaries(userId: string): Promise<AxiosResponse> {
    return requests.get(`/internal-transfer/api/beneficiary/user`)
  },

  createBeneficiary(body: CreateBeneficiaryPayload): Promise<AxiosResponse> {
    return requests.post(`/internal-transfer/api/beneficiary`, body)
  },

  deleteBeneficiary(id: number): Promise<AxiosResponse> {
    return requests.delete(`/internal-transfer/api/beneficiary/${id}`)
  }
}

export default Services
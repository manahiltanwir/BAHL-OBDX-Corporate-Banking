import requests from 'src/services/httpService'
import { AxiosResponse } from 'axios'
import { AuditLoggingForm } from 'src/types/apps/auditLogging'
import { GetParams } from 'src/types/api'

const Services = {
  getAll(body: AuditLoggingForm): Promise<AxiosResponse> {
    return requests.post(`/audit-service/audit-log/search`, body)
  },
  getById(id: string): Promise<AxiosResponse> {
    return requests.get(`/category/${id}`)
  },
  add(body: AuditLoggingForm): Promise<AxiosResponse> {
    return requests.post('/category', body)
  },
  update(id: string, body: AuditLoggingForm): Promise<AxiosResponse> {
    return requests.put(`category/${id}`, body)
  },
  delete(id: string): Promise<AxiosResponse> {
    return requests.delete(`category/${id}`)
  }
  // search({ query }: GetParams): Promise<AxiosResponse> {
  //   return requests.get(`category?${query}`)
  // },
}

export default Services

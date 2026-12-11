import requests from 'src/services/httpService'
import { AxiosResponse } from 'axios'
import { DeviceBindingForm } from 'src/types/apps/deviceBinding'
import { GetParams } from 'src/types/api'

const Services = {
  getAll(userId: String): Promise<AxiosResponse> {
    return requests.get(`/device-management-service/api/user/${userId}`)
  },
  getAllUsersDevices(createdBy: string, fromDate: string | Date, PartyId: string, toDate: string | Date): Promise<AxiosResponse> {
    return requests.get(`/device-management-service/api/adminuser/search?createdBy=${createdBy ? createdBy :''}&partyId=${PartyId ? PartyId : ''}&fromDate=${fromDate ? fromDate : ''}&toDate=${toDate ? toDate: '' }`)
  },
  getById(id: string): Promise<AxiosResponse> {
    return requests.get(`/category/${id}`)
  },
  add(body: DeviceBindingForm): Promise<AxiosResponse> {
    return requests.post('/device-management-service/api/user/register', body)
  },
  update(body: DeviceBindingForm): Promise<AxiosResponse> {
    return requests.put(`/device-management-service/api/user/deregister`, body)
  },
  updateAnyUserDevice(body: DeviceBindingForm): Promise<AxiosResponse> {
    return requests.put(`/device-management-service/api/adminuser/deregister`, body)
  },
  delete(id: string): Promise<AxiosResponse> {
    return requests.delete(`category/${id}`)
  }
}

export default Services


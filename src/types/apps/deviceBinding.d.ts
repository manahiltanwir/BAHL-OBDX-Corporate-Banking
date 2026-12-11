export interface IDeviceBinding {
  id?: number | string | any
  deviceId?: string
  manufacturer?: string
  osVersion?: string
  userId?: string
  createdBy?: string
  deviceType?: string
  creationDate?: string | Date | any
  updatedBy?: string
  PartyId?: string
  updationDate?: string | Date | any
  status?: 'Active' | 'Inactive' | string
  fromDate?: string | Date
  toDate?: string | Date
  username?: string
}

export interface DeviceBindingApi extends IDeviceBinding {
  id: string,
  createdAt: Date
  updatedAt: Date
}

export interface DeviceBindingForm extends IDeviceBinding { }

export type DeviceBindingKeys = keyof DeviceBindingForm;


import { useEffect, useMemo } from 'react'

// ** Third Party Imports
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'

// ** Store Imports
import { useDispatch, useSelector } from 'react-redux'

// ** Import Custom hooks
import useToggleDrawer from 'src/@core/hooks/useToggleDrawer'

// ** import custom hooks
import { RootState, AppDispatch } from 'src/store'

import { deviceBindingSchema } from 'src/@core/schema'

// ** types
import { GetParams } from 'src/services/service'
import { DeviceBindingForm, DeviceBindingKeys, DeviceBindingApi } from 'src/types/apps/deviceBinding'

// ** import API services
import { csvDownload } from 'src/@core/helper/csv-export'

// ** Actions Imports
import { fetchAllAction, fetchOneAction, addAction, updateAction, deleteAction, fetchAllUsersDevicesAction, updateAllUsersDeviceBindingAction } from 'src/store/apps/device-binding'
import { setFormValues } from 'src/@core/helper/setFormValues'

const defaultValues: DeviceBindingForm = {
  createdBy: '',
  userId: '',
  deviceId: ''
}

export const useDeviceBinding = (serviceId: string | null) => {
  // ** Hook
  const { handleDrawer, handleModal } = useToggleDrawer()
  const store = useSelector((state: RootState) => state.deviceBinding)
  const dispatch = useDispatch<AppDispatch>()

  const form = useForm({
    defaultValues,
    mode: 'onChange',
    resolver: yupResolver(deviceBindingSchema.add)
  })

  useEffect(() => {
    serviceId && dispatch(fetchOneAction({ id: serviceId }))
  }, [serviceId])

  const getDeviceBinding = async (id: string) => {
    dispatch(fetchOneAction({ id }))
  }

  const getAllDeviceBinding = async (userId: String) => {
    dispatch(fetchAllAction(userId))
  }

  const addDeviceBinding = async (data: DeviceBindingForm) => {
    dispatch(addAction({ data })).then(({ payload }: any) => {
      if (payload?.statusCode === '10000') {
        form.reset()
        handleDrawer(null)
      } else {
        // console.log('============API_ERROR===============')
        // console.log(payload)
        // console.log('====================================')
      }
    })
  }

  const updateDeviceBinding = async (data: DeviceBindingForm) => {
    dispatch(updateAction({ data })).then(({ payload }: any) => {
      if (payload?.statusCode === '10000') {
        form.reset()
        handleDrawer(null)
      } else {
        // console.log('============API_ERROR===============')
        // console.log(payload)
        // console.log('====================================')
      }
    })
  }

  const updateAllUsersDeviceBinding = async (data: DeviceBindingForm) => {
    dispatch(updateAllUsersDeviceBindingAction({ data })).then(({ payload }: any) => {
      if (payload?.statusCode === '10000') {
        form.reset()
        handleDrawer(null)
      } else {
        // console.log('============API_ERROR===============')
        // console.log(payload)
        // console.log('====================================')
      }
    })
  }

  const getAllUsersDevices = async (data: DeviceBindingForm) => {
    dispatch(fetchAllUsersDevicesAction(data as any)).then(({ payload }: any) => {
      if (payload?.statusCode === '10000') {
        form.reset()
        handleDrawer(null)
      } else {
        // console.log('============API_ERROR===============')
        // console.log(payload)
        // console.log('====================================')
      }
    })
  }


  const deleteDeviceBinding = async (id: string) => {
    dispatch(deleteAction({ id })).then(({ payload }: any) => {
      if (payload?.statusCode === '10000') {
        handleModal(null)
      } else {
        // console.log('============API_ERROR===============')
        // console.log(payload)
        // console.log('====================================')
      }
    })
  }

//   const exportCategories = async () => {
//     csvDownload('category', store.entities)
//   }

  return {
    form,
    store,
    getDeviceBinding,
    getAllDeviceBinding,
    addDeviceBinding,
    updateDeviceBinding,
    deleteDeviceBinding,
    getAllUsersDevices,
    updateAllUsersDeviceBinding
    // exportCategories
  }
}

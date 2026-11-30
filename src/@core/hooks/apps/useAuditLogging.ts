import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useDispatch, useSelector } from 'react-redux'
import useToggleDrawer from 'src/@core/hooks/useToggleDrawer'
import { RootState, AppDispatch } from 'src/store'
import { AuditLoggingApi, AuditLoggingForm, AuditLoggingKeys } from 'src/types/apps/auditLogging'
import { csvDownload } from 'src/@core/helper/csv-export'
import { fetchAllAction, fetchOneAction } from 'src/store/apps/audit-logging'
import { setFormValues } from 'src/@core/helper/setFormValues'

const defaultValues: AuditLoggingForm = {
  userId: '',
  partyId: '',
  status: '',
  userName: '',
  httpMethod: '',
  userIpAddress: '',
  location: '',
  activity: '',
  creationDateFrom: '',
  creationDateTo: ''
}


export const useAuditLogging = (serviceId: string | null) => {

  const { handleModal } = useToggleDrawer()

  const store = useSelector((state: RootState) => state.auditLogging)
  const dispatch = useDispatch<AppDispatch>()

  const form = useForm<AuditLoggingForm>({
    defaultValues,
    mode: 'onChange'
  })

  useEffect(() => {
    if (!serviceId) return

    if (store.entity && 'id' in store.entity && (store.entity as any).userDTO) {
      setFormValues<AuditLoggingKeys, AuditLoggingApi>(store.entity as any, (key, value) => {
        form.setValue(key, value)
      })
    }
  }, [store.entity, serviceId])

  const getUser = async (id: String) => {
    return dispatch(fetchOneAction(id as string))
  }


  const getUsers = async (data: AuditLoggingForm) => {
    return dispatch(fetchAllAction(data))
  }


  const exportUsers = async () => {
    csvDownload('user', store.entities)
  }

  return {
    form,
    store,
    getUser,
    getUsers,
    exportUsers,
    dispatch
  }
}

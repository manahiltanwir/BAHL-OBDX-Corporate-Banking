import { useDispatch, useSelector } from 'react-redux'
import { RootState, AppDispatch } from 'src/store'
import {
  generateOfttPaymentIdAction,
  uploadOfttAttachmentAction,
  deleteOfttAttachmentAction,
  createOfttSinglePaymentAction,
  clearAll
} from 'src/store/apps/oftt-single-payment'
import { OfttAttachmentPayload, OfttSinglePaymentPayload } from 'src/types/apps/ofttSinglePayment'

const useOfttSinglePayment = () => {
  const dispatch = useDispatch<AppDispatch>()
  const store = useSelector((state: RootState) => state.ofttSinglePayment)

  // Error ka toast slice me dikhta hai. Yahan reject hone par caller .catch laga sakta hai
  const generatePaymentId = () => dispatch(generateOfttPaymentIdAction()).unwrap()

  const uploadAttachment = (payload: OfttAttachmentPayload) => dispatch(uploadOfttAttachmentAction(payload)).unwrap()

  const deleteAttachment = (attachmentId: number) => dispatch(deleteOfttAttachmentAction(attachmentId)).unwrap()

  const createPayment = (payload: OfttSinglePaymentPayload) => dispatch(createOfttSinglePaymentAction(payload)).unwrap()

  const resetPayment = () => dispatch(clearAll())

  return {
    paymentId: store.paymentId,
    paymentIdStatus: store.paymentIdStatus,
    attachments: store.attachments,
    paymentStatus: store.paymentStatus,
    result: store.result,
    generatePaymentId,
    uploadAttachment,
    deleteAttachment,
    createPayment,
    resetPayment
  }
}

export default useOfttSinglePayment

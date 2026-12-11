import { createSlice, createAsyncThunk, Dispatch } from '@reduxjs/toolkit'
import toast from 'react-hot-toast'
import { RootState } from 'src/store'
import {
  generateOfttPaymentId,
  uploadOfttAttachment,
  deleteOfttAttachment,
  createOfttSinglePayment
} from 'src/services'
import {
  OfttAttachmentPayload,
  OfttUploadedAttachment,
  OfttSinglePaymentPayload,
  OfttSinglePaymentResult
} from 'src/types/apps/ofttSinglePayment'

const createThunk = createAsyncThunk.withTypes<{
  state: RootState
  dispatch: Dispatch<any>
  rejectValue: string
}>()

// Backend ka message toast me dikhata hai (401/403 samet) aur thunk ko reject karta hai
const ApiError = (error: any, rejectWithValue: (reason: string) => any) => {
  const data = error?.response?.data
  const message = data?.message || data?.error_message || error?.message || 'Something went wrong'

  toast.error(message)

  return rejectWithValue(message)
}

// HTTP 200 ke baad bhi body me kamyabi na ho to
const failed = (message: string, rejectWithValue: (reason: string) => any) => {
  toast.error(message)

  return rejectWithValue(message)
}

// 1. Page khulte hi. Payment ID pehle se ho (review se wapas aane par) ya call chal rahi ho to dobara nahi chalti
export const generateOfttPaymentIdAction = createThunk(
  'ofttSinglePayment/generatePaymentId',
  async (_: void, { rejectWithValue }) => {
    try {
      const body = (await generateOfttPaymentId()).data
      const paymentId = typeof body?.data === 'string' ? body.data.trim() : ''

      if (Number(body?.status) !== 200 || !paymentId) {
        return failed(body?.message || 'Unable to generate payment ID', rejectWithValue)
      }

      return paymentId
    } catch (error) {
      return ApiError(error, rejectWithValue)
    }
  },
  {
    condition: (_, { getState }) => {
      const { paymentId, paymentIdStatus } = getState().ofttSinglePayment

      return !paymentId && paymentIdStatus !== 'pending'
    }
  }
)

// 2. Har attachment par. Is API ke response me status nahi hota, sirf attachmentId se kamyabi pehchanti hai
export const uploadOfttAttachmentAction = createThunk(
  'ofttSinglePayment/uploadAttachment',
  async (payload: OfttAttachmentPayload, { rejectWithValue }) => {
    try {
      const body = (await uploadOfttAttachment(payload)).data

      if (typeof body?.attachmentId !== 'number') {
        return failed(body?.message || 'Attachment could not be uploaded', rejectWithValue)
      }

      const uploaded: OfttUploadedAttachment = { attachmentId: body.attachmentId, fileName: payload.fileName }

      return uploaded
    } catch (error) {
      return ApiError(error, rejectWithValue)
    }
  }
)

// 3. Attachment hatane par
export const deleteOfttAttachmentAction = createThunk(
  'ofttSinglePayment/deleteAttachment',
  async (attachmentId: number, { rejectWithValue }) => {
    try {
      const body = (await deleteOfttAttachment(attachmentId)).data

      if (Number(body?.status) !== 200) {
        return failed(body?.message || 'Attachment could not be deleted', rejectWithValue)
      }

      return attachmentId
    } catch (error) {
      return ApiError(error, rejectWithValue)
    }
  }
)

// 4. Review page par Confirm & Transfer. Is API ka status string "SUCCESS" hota hai
export const createOfttSinglePaymentAction = createThunk(
  'ofttSinglePayment/createPayment',
  async (payload: OfttSinglePaymentPayload, { rejectWithValue }) => {
    try {
      const body = (await createOfttSinglePayment(payload)).data

      if (String(body?.status).toUpperCase() !== 'SUCCESS' || !body?.data) {
        return failed(body?.message || 'Payment could not be completed', rejectWithValue)
      }

      return body.data
    } catch (error) {
      return ApiError(error, rejectWithValue)
    }
  }
)

interface OfttSinglePaymentState {
  paymentId: string
  paymentIdStatus: 'idle' | 'pending' | 'success' | 'error'
  attachments: OfttUploadedAttachment[]
  paymentStatus: 'idle' | 'pending' | 'success' | 'error'
  result: OfttSinglePaymentResult | null
}

const initialState: OfttSinglePaymentState = {
  paymentId: '',
  paymentIdStatus: 'idle',
  attachments: [],
  paymentStatus: 'idle',
  result: null
}

const ofttSinglePaymentSlice = createSlice({
  name: 'ofttSinglePayment',
  initialState,
  reducers: {
    // Naya payment shuru karte waqt ya payment kamyab hone ke baad
    clearAll: () => initialState
  },
  extraReducers: builder => {
    builder
      .addCase(generateOfttPaymentIdAction.pending, state => {
        state.paymentIdStatus = 'pending'
      })
      .addCase(generateOfttPaymentIdAction.fulfilled, (state, action) => {
        state.paymentIdStatus = 'success'
        state.paymentId = action.payload
      })
      .addCase(generateOfttPaymentIdAction.rejected, (state, action) => {
        // condition ki wajah se cancel hone par status nahi badalna
        if (!action.meta.condition) state.paymentIdStatus = 'error'
      })
      .addCase(uploadOfttAttachmentAction.fulfilled, (state, action) => {
        if (!state.attachments.some(item => item.attachmentId === action.payload.attachmentId)) {
          state.attachments.push(action.payload)
        }
      })
      .addCase(deleteOfttAttachmentAction.fulfilled, (state, action) => {
        state.attachments = state.attachments.filter(item => item.attachmentId !== action.payload)
      })
      .addCase(createOfttSinglePaymentAction.pending, state => {
        state.paymentStatus = 'pending'
      })
      .addCase(createOfttSinglePaymentAction.fulfilled, (state, action) => {
        state.paymentStatus = 'success'
        state.result = action.payload
      })
      .addCase(createOfttSinglePaymentAction.rejected, state => {
        state.paymentStatus = 'error'
      })
  }
})

export const { clearAll } = ofttSinglePaymentSlice.actions
export default ofttSinglePaymentSlice.reducer

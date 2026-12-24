import { createSlice, createAsyncThunk, Dispatch } from '@reduxjs/toolkit'
import toast from 'react-hot-toast'
import { RootState } from 'src/store'
import { getInqOfttList, getInqOfttDetail } from 'src/services'
import { InqOfttPayment, InqOfttDetail, InqOfttInquiryPayload } from 'src/types/apps/inqOftt'

const createThunk = createAsyncThunk.withTypes<{
  state: RootState
  dispatch: Dispatch<any>
  rejectValue: string
}>()

// Error message toast me dikha kar thunk reject karta hai
const failed = (message: string, rejectWithValue: (reason: string) => any) => {
  toast.error(message)

  return rejectWithValue(message)
}

const getErrorMessage = (error: any) => error?.response?.data?.message || error?.message || 'Something went wrong'

export const fetchInqOfttListAction = createThunk('inqOftt/fetchList', async (_: void, { rejectWithValue }) => {
  try {
    const body = (await getInqOfttList()).data

    if (String(body?.status).toUpperCase() !== 'SUCCESS') {
      return failed(body?.message || 'Unable to load payments', rejectWithValue)
    }

    return body.data ?? []
  } catch (error) {
    return failed(getErrorMessage(error), rejectWithValue)
  }
})

export const fetchInqOfttDetailAction = createThunk(
  'inqOftt/fetchDetail',
  async (payload: InqOfttInquiryPayload, { rejectWithValue }) => {
    try {
      const body = (await getInqOfttDetail(payload)).data
      const detail = body?.data?.forexInstrumentDetailsList?.[0]

      if (!detail) return failed(body?.message || 'Payment details not found', rejectWithValue)

      return detail
    } catch (error) {
      return failed(getErrorMessage(error), rejectWithValue)
    }
  }
)

interface InqOfttState {
  list: InqOfttPayment[]
  listStatus: 'idle' | 'pending' | 'success' | 'error'
  detail: InqOfttDetail | null
  detailStatus: 'idle' | 'pending' | 'success' | 'error'
  detailRequestId: string // sirf aakhri click ka response lena hai
}

const initialState: InqOfttState = {
  list: [],
  listStatus: 'idle',
  detail: null,
  detailStatus: 'idle',
  detailRequestId: ''
}

const inqOfttSlice = createSlice({
  name: 'inqOftt',
  initialState,
  reducers: {
    clearDetail: state => {
      state.detail = null
      state.detailStatus = 'idle'
      state.detailRequestId = ''
    }
  },
  extraReducers: builder => {
    builder
      .addCase(fetchInqOfttListAction.pending, state => {
        state.listStatus = 'pending'
      })
      .addCase(fetchInqOfttListAction.fulfilled, (state, action) => {
        state.listStatus = 'success'
        state.list = action.payload
      })
      .addCase(fetchInqOfttListAction.rejected, state => {
        state.listStatus = 'error'
        state.list = []
      })
      .addCase(fetchInqOfttDetailAction.pending, (state, action) => {
        state.detailStatus = 'pending'
        state.detail = null
        state.detailRequestId = action.meta.requestId
      })
      .addCase(fetchInqOfttDetailAction.fulfilled, (state, action) => {
        if (state.detailRequestId !== action.meta.requestId) return

        state.detailStatus = 'success'
        state.detail = action.payload
      })
      .addCase(fetchInqOfttDetailAction.rejected, (state, action) => {
        if (state.detailRequestId !== action.meta.requestId) return

        state.detailStatus = 'error'
      })
  }
})

export const { clearDetail } = inqOfttSlice.actions
export default inqOfttSlice.reducer
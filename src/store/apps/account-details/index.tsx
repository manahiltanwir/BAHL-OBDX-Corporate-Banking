import { createSlice, createAsyncThunk, Dispatch } from '@reduxjs/toolkit'
import { RootState , AppDispatch} from 'src/store'
import { extractCasaRecord, getCasaAccountDetails, isCasaBodyOk, toAccountDetails } from 'src/services'
import { AccountDetails, CasaReadRequest } from 'src/types/apps/accountDetails'
// ApiError ka import bilkul waisa hi rakhein jaisa aap ki dosri slices me hai

const createThunk = createAsyncThunk.withTypes<{
  state: RootState
  dispatch: Dispatch<any>
  rejectValue: string
}>()

const ApiError = (error: any, dispatch: AppDispatch, rejectWithValue:
(reason: string) => any) => {
  dispatch(accountDetailsSlice.actions.handleStatus('error'))
  return rejectWithValue(error.response?.data?.message || 'Something Went Wrong') }

export const fetchAccountDetailsAction = createThunk(
  'accountDetails/fetch',
  async (payload: CasaReadRequest, { dispatch, rejectWithValue }) => {
    try {
      const res = await getCasaAccountDetails(payload)
      const body = res.data
      const record = extractCasaRecord(body)

      if (!isCasaBodyOk(body) || !record) {
        return rejectWithValue(body?.message || 'Account details not found')
      }

      return toAccountDetails(record)
    } catch (error) {
      return ApiError(error, dispatch, rejectWithValue)
    }
  }
)

interface AccountDetailsState {
  details: AccountDetails | null
  status: 'idle' | 'pending' | 'success' | 'error'
  error: string
  currentRequestId: string | null
}

const initialState: AccountDetailsState = {
  details: null,
  status: 'idle',
  error: '',
  currentRequestId: null
}

const accountDetailsSlice = createSlice({
  name: 'accountDetails',
  initialState,
  reducers: {
    handleStatus: (state, action) => {
      state.status = action.payload
    },
    clearAll: () => initialState
  },
  
  extraReducers: builder => {
    builder
      .addCase(fetchAccountDetailsAction.pending, (state, action) => {
        state.status = 'pending'
        state.error = ''
        state.details = null // account badalte hi purani account ki details hat jayein
        state.currentRequestId = action.meta.requestId
      })
      .addCase(fetchAccountDetailsAction.fulfilled, (state, action) => {
        // LOV jaldi jaldi badalne par purane request ka jawab ignore hota hai
        if (state.currentRequestId !== action.meta.requestId) return

        state.status = 'success'
        state.details = action.payload
      })
      .addCase(fetchAccountDetailsAction.rejected, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return

        state.status = 'error'
        state.details = null
        state.error = (action.payload as string) || 'Unable to load account details'
      })
  }
})

export const { clearAll } = accountDetailsSlice.actions
export default accountDetailsSlice.reducer

import { createAsyncThunk, createSlice, Dispatch } from '@reduxjs/toolkit'
import { AppDispatch, RootState } from 'src/store'
import toast from 'react-hot-toast'
import { AuditLoggingService } from 'src/services'
import { GetParams } from 'src/types/api'
import { AuditLoggingApi, AuditLoggingForm } from 'src/types/apps/auditLogging'

interface InitialState {
  entities: AuditLoggingApi[]
  roleEntities: any[]
  entity: Partial<AuditLoggingApi>
  params: GetParams
  status: 'pending' | 'error' | 'success' | 'idle'
}8

// Api Error
const ApiError = (error: any, dispatch: AppDispatch, rejectWithValue: (reasaon: string) => void) => {
  dispatch(Slice.actions.handleStatus('error'))
  toast.error(error?.response ? error.response.data.message : 'Something Went Wrong')
  return rejectWithValue(error.response.data.message || 'Something Went Wrong')
}

const createAppAsyncThunk = createAsyncThunk.withTypes<{ state: RootState; dispatch: Dispatch<any> }>()


// ** Fetch One (by userId)
export const fetchOneAction = createAppAsyncThunk(
  'auditLogging/fetchOne',
  async (id: string, { dispatch, rejectWithValue }) => {
    dispatch(Slice.actions.handleStatus('pending'))
    try {
      const response = await AuditLoggingService.getById(id)
      dispatch(Slice.actions.handleStatus('success'))

      // Response { status, message, data } ho ya seedha entity, dono handle hain
      const body = response.data
      const unwrapped = body?.data ?? body

      return Array.isArray(unwrapped) ? unwrapped[0] : unwrapped
    } catch (error: any) {
      return ApiError(error, dispatch, rejectWithValue)
    }
  }
)

// ** Fetch All (search)
export const fetchAllAction = createAppAsyncThunk(
  'auditLogging/fetchAll',
  async (data: AuditLoggingForm, { dispatch, rejectWithValue }) => {
    dispatch(Slice.actions.handleStatus('pending'))
    try {
      const response = await AuditLoggingService.getAll(data)
      dispatch(Slice.actions.handleStatus('success'))
      return response.data
    } catch (error: any) {
      return ApiError(error, dispatch, rejectWithValue)
    }
  }
)

// ** Clear All Data
export const clearAction = createAppAsyncThunk('auditLogging/clear', async (_arg: { id: string }, { dispatch }) => {
  dispatch(Slice.actions.handleClearAll())
})

export const Slice = createSlice({
  name: 'auditLogging',
  initialState: {
    entities: [],
    roleEntities: [],
    entity: {},
    params: {},
    status: 'idle'
  } as InitialState,
  reducers: {
    handleStatus: (state, action) => {
      state.status = action.payload
    },
    handleQuery: (state, action) => {
      const prev_query = state.params.query || {}
      state.params.query = { ...prev_query, ...action.payload }
    },
    handleClearAll: state => {
      state.entities = []
      state.entity = {}
    }
  },
  extraReducers: builder => {
    builder.addCase(fetchAllAction.fulfilled, (state, action) => {
      state.entities = action.payload
    })

    builder.addCase(fetchOneAction.fulfilled, (state, action) => {
      state.entity = (action.payload as any) ?? {}
    })
  }
})

export default Slice.reducer

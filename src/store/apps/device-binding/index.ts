// ** Redux Imports
import { createAsyncThunk, createSlice, Dispatch } from '@reduxjs/toolkit'
import { AppDispatch, RootState } from 'src/store'

// ** Toast
import toast from 'react-hot-toast'

// ** Employee Service Imports
import { DeviceBindingService } from 'src/services'

// ** Types Imports
import { GetParams } from 'src/types/api'
import { DeviceBindingApi, DeviceBindingForm, IDeviceBinding } from 'src/types/apps/deviceBinding'

// ** Initial State Of Slice

interface InitialState {
  entities: DeviceBindingApi[] | []
  adminEntites: DeviceBindingApi[] | []
  entity: DeviceBindingApi | {}
  params: GetParams
  status: 'pending' | 'error' | 'success' | 'idle'
}

// Api Error
const ApiError = (error: any, dispatch: AppDispatch, rejectWithValue: (reasaon: string) => void) => {
  dispatch(Slice.actions.handleStatus('error'))
  toast.error(error?.response ? error.response.data.message : 'Something Went Wrong')
  return rejectWithValue(error.response.data.message || 'Something Went Wrong')
}

const createAppAsyncThunk = createAsyncThunk.withTypes<{
  state: RootState
  dispatch: Dispatch<any>
}>()

// ** Fetch One
export const fetchOneAction = createAppAsyncThunk(
  'deviceBinding/fetchOne',
  async ({ id }: { id: string }, { getState, dispatch, rejectWithValue }) => {
    dispatch(Slice.actions.handleStatus('pending'))
    try {
      const response = await DeviceBindingService.getById(id)
      dispatch(Slice.actions.handleStatus('success'))
      return response.data
    } catch (error: any) {
      return ApiError(error, dispatch, rejectWithValue)
    }
  }
)

// ** Fetch All
export const fetchAllAction = createAppAsyncThunk(
  'deviceBinding/fetchAll',
  async (userId: String, { getState, dispatch, rejectWithValue }) => {
    dispatch(Slice.actions.handleStatus('pending'))
    try {
      const response = await DeviceBindingService.getAll(userId)
      dispatch(Slice.actions.handleStatus('success'))
      return response.data
    } catch (error: any) {
      return ApiError(error, dispatch, rejectWithValue)
    }
  }
)

// ** Fetch All Devices for All users
export const fetchAllUsersDevicesAction = createAppAsyncThunk(
  'deviceBinding/fetchAllUsersDevicesAction',
  async (
    { username, fromDate, PartyId, toDate }: { username: string; fromDate: string | Date; PartyId: string; toDate: string | Date },
    { getState, dispatch, rejectWithValue }
  ) => {
    dispatch(Slice.actions.handleStatus('pending'))
    try {
      const response = await DeviceBindingService.getAllUsersDevices(username, fromDate, PartyId, toDate)
      dispatch(Slice.actions.handleStatus('success'))
      return response.data
    } catch (error: any) {
      return ApiError(error, dispatch, rejectWithValue)
    }
  }
)

// ** Add
export const addAction = createAppAsyncThunk(
  'deviceBinding/add',
  async ({ data }: { data: DeviceBindingForm }, { getState, dispatch, rejectWithValue }) => {
    dispatch(Slice.actions.handleStatus('pending'))
    try {
      const response = await DeviceBindingService.add(data)
      toast.success(response.data.message || 'Added succesfully!')
      dispatch(Slice.actions.handleStatus('success'))
      return response.data
    } catch (error: any) {
      return ApiError(error, dispatch, rejectWithValue)
    }
  }
)

// ** Update
export const updateAction = createAppAsyncThunk(
  'deviceBinding/update',
  async ({ data }: { data: DeviceBindingForm }, { getState, dispatch, rejectWithValue }) => {
    dispatch(Slice.actions.handleStatus('pending'))
    try {
      const response = await DeviceBindingService.update(data)
      toast.success(response.data.message || 'updated succesfully!')
      dispatch(Slice.actions.handleStatus('success'))
      return response.data
    } catch (error: any) {
      return ApiError(error, dispatch, rejectWithValue)
    }
  }
)

// ** Update
export const updateAllUsersDeviceBindingAction = createAppAsyncThunk(
  'deviceBinding/updateAllUsersDeviceBindingAction',
  async ({ data }: { data: DeviceBindingForm }, { getState, dispatch, rejectWithValue }) => {
    dispatch(Slice.actions.handleStatus('pending'))
    try {
      const response = await DeviceBindingService.updateAnyUserDevice(data)
      toast.success(response.data.message || 'updated succesfully!')
      dispatch(Slice.actions.handleStatus('success'))
      return response.data
    } catch (error: any) {
      return ApiError(error, dispatch, rejectWithValue)
    }
  }
)

// ** Delete
export const deleteAction = createAppAsyncThunk(
  'deviceBinding/delete',
  async ({ id }: { id: string }, { getState, dispatch, rejectWithValue }) => {
    dispatch(Slice.actions.handleStatus('pending'))
    try {
      const response = await DeviceBindingService.delete(id)
      toast.success('deleted succesfully!')
      dispatch(Slice.actions.handleStatus('success'))
      return response.data
    } catch (error: any) {
      return ApiError(error, dispatch, rejectWithValue)
    }
  }
)

export const Slice = createSlice({
  name: 'deviceBinding',
  initialState: {
    entities: [],
    adminEntites: [],
    entity: {},
    params: {}
  } as InitialState,
  reducers: {
    handleStatus: (state, action) => {
      state.status = action.payload
    },
    handleQuery: (state, action) => {
      const prev_query = state.params.query || {}
      state.params.query = { ...prev_query, ...action.payload }
    }
  },
  extraReducers: builder => {
    builder.addCase(fetchAllAction.fulfilled, (state, action) => {
      const { data } = action.payload
      state.entities = data.filter((ele: IDeviceBinding) => ele.status == 'Active') || []
    })
    builder.addCase(fetchAllUsersDevicesAction.fulfilled, (state, action) => {
      const data  = action.payload
      state.adminEntites = data.filter((ele: IDeviceBinding) => ele.status == 'Active') || []
    })
    builder.addCase(addAction.fulfilled, (state, action) => {
      const { data } = action.payload
      const updatedData = [...(state.entities || [])]
      state.entities = updatedData.filter(ele => ele.id != data.id)
    })
    builder.addCase(updateAction.fulfilled, (state, action) => {
      const { data } = action.payload
      const updatedData = [...(state.entities || [])]
      state.entities = updatedData.filter(ele => ele.id != data.id)
    })
    builder.addCase(updateAllUsersDeviceBindingAction.fulfilled, (state, action) => {
      const { data } = action.payload
      const updatedData = [...(state.adminEntites || [])]
      state.adminEntites = updatedData.filter(ele => ele.id != data.id)
    })
  }
})

export default Slice.reducer

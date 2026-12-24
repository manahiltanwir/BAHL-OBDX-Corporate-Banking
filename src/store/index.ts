// ** Toolkit imports
import { configureStore } from '@reduxjs/toolkit'

// ** Reducers
import category from 'src/store/apps/category'
import dashboard from 'src/store/apps/dashboard'
import userManagement from 'src/store/apps/userManagement'
import partyManagement from 'src/store/apps/party-management'
import accountMapping from 'src/store/apps/party-account-access'
import userAccountAccess from 'src/store/apps/user-account-access'
import roleTransactionMapping from 'src/store/apps/role-transaction-mapping'
import workflowPartySearch from 'src/store/apps/work-flow-management'
import rulePartySearch from 'src/store/apps/rule-management'
import viewStatement from 'src/store/apps/view-statement'
import adminWorkflowManagement from 'src/store/apps/admin-workflow-management'
import adminRuleManagement from 'src/store/apps/admin-rule-management'
import backofficeWorkflowManagement from 'src/store/apps/backoffice-workflow-management'
import lc from 'src/store/apps/lc'
import approvalActivity from 'src/store/apps/approval-activity'
import adminUserManagement from 'src/store/apps/admin-user-management'
import internalFundTransfer from 'src/store/apps/internal-fund-transfer'
import beneficiary from 'src/store/apps/beneficiary'
import transactionAspects from 'src/store/apps/transaction-aspects'
import certificateReducer from 'src/store/apps/certificate'
import termDeposit from 'src/store/apps/term-deposit'
import alertMaintenance from 'src/store/apps/alert-maintenance'
import ofttBeneficiary from 'src/store/apps/oftt-beneficiary'
import ofttPayment from 'src/store/apps/oftt-payment'
import { setupListeners } from '@reduxjs/toolkit/query'
import { pokemonApi } from 'src/store/apps/category/rtk'
import recentTransactions from 'src/store/apps/recent-transactions'
import accountDetailsReducer from 'src/store/apps/account-details'
import auditLogging from 'src/store/apps/audit-logging'
import deviceBinding from 'src/store/apps/device-binding'
import ofttSinglePayment from 'src/store/apps/oftt-single-payment'
import inqOftt from 'src/store/apps/inq-oftt'

export const store = configureStore({
  reducer: {
    // report,
    // assignment,
    certificate: certificateReducer,
    dashboard,
    category,
    userManagement,
    adminUserManagement,
    partyManagement,
    accountMapping,
    userAccountAccess,
    roleTransactionMapping,
    workflowPartySearch,
    rulePartySearch,
    viewStatement,
    adminWorkflowManagement,
    adminRuleManagement,
    backofficeWorkflowManagement,
    lc,
    approvalActivity,
    internalFundTransfer,
    beneficiary,
    transactionAspects,
    termDeposit,
    alertMaintenance,
	  ofttBeneficiary,
    ofttPayment,
    recentTransactions,
    accountDetails: accountDetailsReducer,
    auditLogging,
    deviceBinding,
    ofttSinglePayment,
    inqOftt,
    // Add the generated reducer as a specific top-level slice
    [pokemonApi.reducerPath]: pokemonApi.reducer,
  },
  // Adding the api middleware enables caching, invalidation, polling,
  // and other useful features of `rtk-query`.
  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({
      serializableCheck: false
    }).concat(pokemonApi.middleware)
})

// optional, but required for refetchOnFocus/refetchOnReconnect behaviors
// see `setupListeners` docs - takes an optional callback as the 2nd arg for customization
setupListeners(store.dispatch)

export type AppDispatch = typeof store.dispatch
export type RootState = ReturnType<typeof store.getState>

export interface Redux {
  // getState: typeof store.getState
  // dispatch: Dispatch<any>
}

// export const createAppAsyncThunk = createAsyncThunk.withTypes<{
//   state: RootState
//   dispatch: Dispatch<any>
//   rejectValue: string
//   extra: { s: string; n: number }
// }>()
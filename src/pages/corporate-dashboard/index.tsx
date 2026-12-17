import React, { useEffect, useMemo, useState } from 'react'
import { useDashboard } from 'src/@core/hooks/apps/useDashboard'
import { Grid } from '@mui/material'
import CasaAccountCarousel from 'src/@core/components/apps/corporate-dashboard/components/CasaAccountCarousel'
import RecentTransactions from 'src/@core/components/apps/corporate-dashboard/components/RecentTransactions'
import CasaAccountsTable from 'src/@core/components/apps/corporate-dashboard/components/CasaAccountsTable'
import { useAuth } from 'src/hooks/useAuth'
import { useRouter } from 'next/router'
import ApprovalRequests from 'src/@core/components/TransactionActivity/ApprovalRequests'
import { useRecentTransactions } from 'src/@core/hooks/apps/useRecentTransactions'

const Page = () => {
  const { getAll, store } = useDashboard(null)
  const { push } = useRouter()
  const { transactions, isLoading, status, error, fetchRecentTransactions } = useRecentTransactions()
  const { user } = useAuth()
  const hasApprovalAccess =
    Array.isArray(user?.userProfile?.authorizedUIComponents) &&
    user.userProfile.authorizedUIComponents.some((ele: any) => ele?.component === 'approval-screen-page')

  useEffect(() => {
       getAll('')
  }, [])

const accountOptions = useMemo(() => {
  const seen = new Set<string>()

  return ((store?.entities ?? []) as any[])
    .filter(acc => {
      if (!acc || seen.has(acc.accountNumber)) return false
      seen.add(acc.accountNumber)

      return true
    })
    .map(acc => ({
      value: acc.accountNumber as string,
      label: acc.accountTitle ? `${acc.accountNumber} - ${acc.accountTitle}` : String(acc.accountNumber)
    }))
}, [store?.entities])

const [selectedAccount, setSelectedAccount] = useState('')

useEffect(() => {
  if (selectedAccount) fetchRecentTransactions(selectedAccount).catch(() => undefined)
}, [selectedAccount])

  return (
    <React.Fragment>
      <Grid container spacing={6} className='match-height'>
        <Grid item xs={12}>
          <CasaAccountCarousel
            accounts={store.entities as any}
            btnLabel='View Details'
            onViewDetails={account => {
              try {
                sessionStorage.setItem('selectedAccountNumber', account.accountNumber)
              } catch {}
              push('/Corporate-InnerPages/Account/account-details?view=details')
            }}
          />
        </Grid>

        <Grid item xs={12}>
          <CasaAccountsTable accounts={store.entities as any} />
        </Grid>

        {hasApprovalAccess && (
          <Grid item xs={12}>
            <ApprovalRequests />
          </Grid>
        )}

        <Grid item xs={12}>
          <RecentTransactions
          accounts={accountOptions}
          loading={isLoading}
          selectedAccount={selectedAccount}
          onAccountChange={setSelectedAccount}
          transactions={transactions}
          onViewAll={() => push(`/Corporate-InnerPages/Statement/view-statement`)}
          />
        </Grid>
      </Grid>
    </React.Fragment>
  )
}

Page.acl = {
  action: 'itsHaveAccess',
  subject: 'corporate-dashboard-page'
}

export default Page
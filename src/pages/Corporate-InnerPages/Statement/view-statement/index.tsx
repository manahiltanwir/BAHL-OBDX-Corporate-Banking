import React, { useEffect, useMemo, useState } from 'react'
import { Container, Grid, Card, CardContent, Typography, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Box, Divider, Button, ButtonGroup, MenuItem,  TextField} from '@mui/material'
import { alpha } from '@mui/material/styles'
import { useSearchParams } from 'next/navigation'
import { useViewStatement } from 'src/@core/hooks/apps/useViewStatement'
import { useDashboard } from 'src/@core/hooks/apps/useDashboard'
import { useAuth } from 'src/hooks/useAuth'
import { CasaAccount } from 'src/@core/components/apps/corporate-dashboard/components/CasaAccountCarousel'
import { InputField } from 'src/@core/components/form'
import { useForm } from 'react-hook-form'
import { clearAll } from 'src/store/apps/view-statement'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import { useRouter } from 'next/router'
import toast from 'react-hot-toast'
import { parseStatementResponse, formatStatementDate, StatementRow } from 'src/@core/utils/statementMapper'

const BRAND_COLOR = '#15804f'

const SHOW_ERROR_TOAST = true

interface FetchState {
  status: 'idle' | 'loading' | 'success' | 'error'
  message: string
}

type ThunkResult = { meta?: { requestStatus?: string }; payload?: unknown } | undefined

const getErrorMessage = (reason: unknown) =>
  typeof reason === 'string' && reason
    ? reason
    : reason instanceof Error && reason.message
    ? reason.message
    : 'Something went wrong'

const toInputDate = (date: Date) => {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${date.getFullYear()}-${month}-${day}`
}

const getYesterday = () => {
  const date = new Date()
  date.setDate(date.getDate() - 1)
  return toInputDate(date)
}

const getSixMonthsAgo = () => {
  const date = new Date()
  date.setMonth(date.getMonth() - 6)
  return toInputDate(date)
}

const Page = () => {
  const router = useRouter()

  const {
    user: { userId }
  } = useAuth()

  const searchParams = useSearchParams()
  const accountNumberFromUrl = searchParams.get('accountNumber')
  const { getAll, store: accountStore } = useDashboard(null)
  const { getViewStatements, store, dispatch } = useViewStatement(null)
  const entities = useMemo<StatementRow[]>(() => parseStatementResponse(store.entities).rows, [store.entities])

  const statementAccounts = useMemo(() => {
    const seen = new Set<string>()
    const list: { iban: string; accountNumber: string }[] = []

    ;(accountStore.entities as unknown as (CasaAccount & { iban?: string })[]).forEach(acc => {
      const iban = String(acc?.IBAN ?? acc?.iban ?? '').trim()

      if (!iban || seen.has(iban)) return

      seen.add(iban)
      list.push({ iban, accountNumber: String(acc.accountNumber ?? iban) })
    })

    return list
  }, [accountStore.entities])

  const [selectedAccount, setSelectedAccount] = useState(accountNumberFromUrl || '')
  const [filter, setFilter] = useState<'ALL' | 'CREDIT' | 'DEBIT'>('ALL')
  const [fetchState, setFetchState] = useState<FetchState>({ status: 'idle', message: '' })

  const minDate = useMemo(getSixMonthsAgo, [])
  const maxDate = useMemo(getYesterday, [])

  const showResults = Boolean(accountNumberFromUrl) || fetchState.status === 'success'

  useEffect(() => {
    if (accountNumberFromUrl) {
      setSelectedAccount(accountNumberFromUrl)
    }
  }, [accountNumberFromUrl])

  useEffect(() => {
    if (!accountNumberFromUrl && userId) {
      getAll(userId)
    }

    return () => {
      dispatch(clearAll({ id: '1' }))
    }
  }, [accountNumberFromUrl, userId])

  const { control, watch, setValue } = useForm({
    defaultValues: {
      fromDate: maxDate,
      toDate: maxDate
    }
  })

  const watchedFromDate = watch('fromDate')
  const watchedToDate = watch('toDate')

  useEffect(() => {
    if (watchedFromDate && watchedToDate && watchedToDate < watchedFromDate) {
      setValue('toDate', watchedFromDate)
    }
  }, [watchedFromDate, watchedToDate, setValue])

  const isRangeValid =
    Boolean(watchedFromDate) &&
    Boolean(watchedToDate) &&
    watchedFromDate >= minDate &&
    watchedFromDate <= maxDate &&
    watchedToDate >= watchedFromDate &&
    watchedToDate <= maxDate

  const handleAccountChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    dispatch(clearAll({ id: '1' }))
    setFetchState({ status: 'idle', message: '' })

    const accountNumber = event.target.value

    setSelectedAccount(accountNumber) // Sirf state update hogi, API call nahi
    setFilter('ALL')
  }

  const handleFetchStatements = async () => {
    if (!selectedAccount || !isRangeValid) return

    dispatch(clearAll({ id: '1' }))
    setFetchState({ status: 'loading', message: '' })

    const apiFromDate = watchedFromDate ? `${watchedFromDate}T00:00:00.000` : ''
    const apiToDate = watchedToDate ? `${watchedToDate}T23:59:59.999` : ''

    const showError = (reason: unknown) => {
      const message = getErrorMessage(reason)

      setFetchState({ status: 'error', message })
      if (SHOW_ERROR_TOAST) toast.error(message)
    }

    try {
      const result = (await getViewStatements(selectedAccount, apiFromDate, apiToDate)) as unknown as ThunkResult

      if (result?.meta?.requestStatus === 'rejected') {
        showError(result.payload)

        return
      }

      const payload = result?.payload

      if (payload && typeof payload === 'object') {
        const parsed = parseStatementResponse(payload)

        if (!parsed.ok) {
          showError(parsed.message)

          return
        }
      }

      setFetchState({ status: 'success', message: '' })
    } catch (error) {
      showError(error)
    }
  }

  const todayDate = new Date().toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })

  const formatAmount = (value: number | null) =>
    value === null ? '-' : value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  const filteredStatements = entities.filter(item => {
    const amount = item.amount

    if (filter === 'ALL') {
      return true
    }

    if (filter === 'CREDIT') {
      return amount > 0
    }

    if (filter === 'DEBIT') {
      return amount < 0
    }

    return true
  })

  const selectedAccountBalance = useMemo(() => {
    const acc = (accountStore.entities as unknown as any[]).find(a =>
      [a?.IBAN, a?.iban, a?.accountNumber].some(value => value && String(value) === selectedAccount)
    )

    if (!acc) return null

    const rawAmount = acc.availableBalance?.amount ?? acc.balance

    if (rawAmount === null || rawAmount === undefined || rawAmount === '') return null

    const amount = Number(String(rawAmount).replace(/,/g, ''))

    if (!Number.isFinite(amount)) return null

    return { amount, currency: String(acc.availableBalance?.currency || acc.currency || 'PKR') }
  }, [accountStore.entities, selectedAccount])

  const handleBack = () => {
    router.back()
  }

  return (
    <Container maxWidth='lg' sx={{ mt: 4, mb: 4 }}>
      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Box sx={{ mb: 1 }}>
            <Grid item xs={12}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Grid item xs={12}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Button
                      startIcon={<ArrowBackIcon fontSize='small' />}
                      onClick={handleBack}
                      sx={{ color: 'text.secondary' }}
                    >
                      Back
                    </Button>
                    <Typography variant='h5' sx={{ fontWeight: 700 }}>
                      Account Statements
                    </Typography>
                  </Box>
                </Grid>
              </Box>
            </Grid>

            <Typography variant='body2' color='text.secondary'>
              Reviewing recent transaction activity logs for your active account
            </Typography>

            {!accountNumberFromUrl && (
              <Grid container spacing={2} alignItems='center' sx={{ mt: 3 }}>
                <Grid item xs={12} md={4}>
                  <TextField
                    select
                    fullWidth
                    size='small'
                    label='Select Account'
                    value={selectedAccount}
                    onChange={handleAccountChange}
                  >
                    {statementAccounts.map(acc => (
                      <MenuItem key={acc.iban} value={acc.iban}>
                        {acc.accountNumber}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid item xs={12} sm={6} md={2.5}>
                  <InputField
                    name='fromDate'
                    label='From Date'
                    placeholder=''
                    // @ts-ignore
                    type='date'
                    control={control}
                    size='small'
                    fullWidth
                    // @ts-ignore
                    InputLabelProps={{ shrink: true }}
                    inputProps={{
                      min: minDate,
                      max: maxDate
                    }}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={2.5}>
                  <InputField
                    name='toDate'
                    label='To Date'
                    placeholder=''
                    // @ts-ignore
                    type='date'
                    control={control}
                    size='small'
                    fullWidth
                    // @ts-ignore
                    InputLabelProps={{ shrink: true }}
                    inputProps={{
                      min: watchedFromDate,
                      max: maxDate
                    }}
                  />
                </Grid>

                <Grid item xs={12} md={3}>
                  <Button
                    variant='contained'
                    color='primary'
                    onClick={handleFetchStatements}
                    disabled={!selectedAccount || !isRangeValid || fetchState.status === 'loading'}
                    fullWidth 
                    sx={{
                      height: '40px', 
                      whiteSpace: 'nowrap',
                      textTransform: 'none',
                      fontWeight: 'bold'
                    }}
                  >
                    Get Statements
                  </Button>
                </Grid>
              </Grid>
            )}

          </Box>
          <Divider sx={{ my: 2 }} />
        </Grid>

        {fetchState.status === 'error' && (
          <Grid item xs={12}>
            <Typography variant='body1' color='text.secondary' align='center' sx={{ py: 6 }}>
              {fetchState.message}
            </Typography>
          </Grid>
        )}




        {showResults && (
          <>
            <Grid item xs={12}>
              <Card
                sx={{
                  borderRadius: 3,
                  backgroundColor: alpha(BRAND_COLOR, 0.06),
                  border: `1px solid ${alpha(BRAND_COLOR, 0.15)}`,
                  boxShadow: 'none',
                  p: 1
                }}
              >
                <CardContent>
                  <Typography
                    variant='caption'
                    color='text.secondary'
                    sx={{
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      letterSpacing: 0.5
                    }}
                  >
                    Total Balance as of today ({todayDate})
                  </Typography>

                  <Typography
                    variant='h4'
                    sx={{
                      fontWeight: 800,
                      color: BRAND_COLOR,
                      mt: 0.5
                    }}
                  >
                    {selectedAccountBalance
                      ? `${selectedAccountBalance.currency} ${selectedAccountBalance.amount.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        })}`
                      : '-'}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12}>
              <Box sx={{ display: 'flex', justifyContent: 'flex-start', mt: 1 }}>
                <ButtonGroup variant='outlined' aria-label='transaction filter button group'>
                  {(['ALL', 'CREDIT', 'DEBIT'] as const).map(type => (
                    <Button key={type} onClick={() => setFilter(type)}>
                      {type === 'ALL' ? 'All Transactions' : type === 'CREDIT' ? 'Credits (+)' : 'Debits (-)'}
                    </Button>
                  ))}
                </ButtonGroup>
              </Box>
            </Grid>

            <Grid item xs={12}>
              <Card>
                <CardContent sx={{ p: 0 }}>
                  <TableContainer>
                    <Table>
                      <TableHead>
                        <TableRow>
                          {['Value Date', 'Amount', 'Account Number'].map(label => (
                            <TableCell key={label} sx={{ border: 0, py: 2.5 }} align='center'>
                              <Typography variant='body2' sx={{ fontWeight: 700 }}>
                                {label}
                              </Typography>
                            </TableCell>
                          ))}
                          <TableCell sx={{ border: 0, py: 2.5 }} align='center'>
                            <Typography variant='body2' sx={{ fontWeight: 700 }}>
                              Closing Balance
                            </Typography>
                          </TableCell>
                        </TableRow>
                      </TableHead>

                      <TableBody>
                        {filteredStatements.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={4} align='center' sx={{ py: 5 }}>
                              <Typography variant='body2' color='text.secondary'>
                                {selectedAccount
                                  ? `No transactions found.`
                                  : 'Please select an account to view statements.'}
                              </Typography>
                            </TableCell>
                          </TableRow>
                        ) : (
                          filteredStatements.map(row => {
                            const amount = row.amount
                            const isCredit = amount > 0

                            return (
                              <TableRow
                                key={row.id}
                                hover
                                sx={{
                                  '&:last-of-type td': { border: 0 },
                                  transition: 'background-color 0.2s ease'
                                }}
                              >
                                <TableCell sx={{ py: 2.5 }} align='center'>
                                  <Typography variant='body2' color='text.secondary'>
                                    {formatStatementDate(row.postingDate)}
                                  </Typography>
                                </TableCell>

                                <TableCell align='right' sx={{ py: 2.5 }}>
                                  <Typography
                                    variant='body2'
                                    sx={{ fontWeight: 700, color: isCredit ? BRAND_COLOR : '#d32f2f' }}
                                    align='center'
                                  >
                                    {isCredit ? '+' : '-'} {row.currency}{' '}
                                    {Math.abs(amount).toLocaleString('en-US', {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2
                                    })}
                                  </Typography>
                                </TableCell>

                                <TableCell sx={{ py: 2.5 }}>
                                  <Typography
                                    variant='body2'
                                    sx={{ fontFamily: 'monospace', letterSpacing: 0.5, color: 'text.secondary' }}
                                    align='center'
                                  >
                                    {row.accountNo}
                                  </Typography>
                                </TableCell>

                                <TableCell sx={{ py: 2.5 }}>
                                  <Typography variant='body2' sx={{ fontWeight: 600 }} align='center'>
                                    {row.currency} {formatAmount(row.remainingBalance)}
                                  </Typography>
                                </TableCell>
                              </TableRow>
                            )
                          })
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </Card>
            </Grid>
          </>
        )}
      </Grid>
    </Container>
  )
}

Page.acl = {
  action: 'itsHaveAccess',
  subject: 'corporate-account-statement-view-statement-page'
}

export default Page

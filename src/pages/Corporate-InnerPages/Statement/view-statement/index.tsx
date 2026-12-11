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

// Error par page ke saath toast bhi dikhana hai? Nahi chahiye to false kar dein // (agar slice pehle se toast dikha raha ho to double toast se bachne ke liye false rakhein)
const SHOW_ERROR_TOAST = true

// Statement table ki max height (px). Isse zyada rows hon to table ke andar scroll aa jata hai
const STATEMENT_TABLE_MAX_HEIGHT = 520

interface FetchState {
  status: 'idle' | 'loading' | 'success' | 'error'
  message: string
}

// createAsyncThunk ka result (rejected ho to payload me backend ka message hota hai)
type ThunkResult = { meta?: { requestStatus?: string }; payload?: unknown } | undefined

const getErrorMessage = (reason: unknown) =>
  typeof reason === 'string' && reason
    ? reason
    : reason instanceof Error && reason.message
    ? reason.message
    : 'Something went wrong'

// Local date (yyyy-MM-dd). toISOString() UTC deta hai, is liye raat/subah ek din ka farq aa jata hai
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
  // Dev (seedha array) aur SIT ({ code, data: [...] }) dono ka response ek hi shakl me.
  // Slice jo bhi store kare (array ya poora body), yahan dono chalte hain
  const entities = useMemo<StatementRow[]>(() => parseStatementResponse(store.entities).rows, [store.entities])

  // Dropdown ke liye accounts: IBAN dev me `iban` aur SIT me `IBAN` aata hai. IBAN ke bina wale aur duplicates nahi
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

  // 1. Initial state mein agar URL mein account hai toh woh, nahi toh khali string
  const [selectedAccount, setSelectedAccount] = useState(accountNumberFromUrl || '')
  const [filter, setFilter] = useState<'ALL' | 'CREDIT' | 'DEBIT'>('ALL')
  const [fetchState, setFetchState] = useState<FetchState>({ status: 'idle', message: '' })

  // API ka jawab (success ya fail) aane tak dono buttons aur account LOV disable rehte hain
  const isLoading = fetchState.status === 'loading'

  // From aur To dono ki max date kal ki hai (aaj ki date select nahi ho sakti), min date 6 mahine pehle ki
  const minDate = useMemo(getSixMonthsAgo, [])
  const maxDate = useMemo(getYesterday, [])

  // URL wale flow me (accountNumber URL se aaye) pehle ki tarah UI hamesha dikhta rahega
  const showResults = Boolean(accountNumberFromUrl) || fetchState.status === 'success'

  // EFFECT 1: Agar URL mein account number badle, toh local state ko sync karein
  useEffect(() => {
    if (accountNumberFromUrl) {
      setSelectedAccount(accountNumberFromUrl)
    }
  }, [accountNumberFromUrl])

  // EFFECT 2: Dashboard accounts load karne ke liye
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

  // From date aage badhane par agar To date us se pehle reh jaye to usay From date par le aao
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

  // HANDLERS
  const handleAccountChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (isLoading) return

    dispatch(clearAll({ id: '1' }))
    setFetchState({ status: 'idle', message: '' })

    const accountNumber = event.target.value

    setSelectedAccount(accountNumber) // Sirf state update hogi, API call nahi
    setFilter('ALL')
  }

  // Dono buttons (Get Statements / Today's Transactions) isi se API chalate hain
  const loadStatements = async (apiFromDate: string, apiToDate: string) => {
    if (!selectedAccount || isLoading) return

    dispatch(clearAll({ id: '1' }))
    setFetchState({ status: 'loading', message: '' })

    const showError = (reason: unknown) => {
      const message = getErrorMessage(reason)

      setFetchState({ status: 'error', message })
      if (SHOW_ERROR_TOAST) toast.error(message)
    }

    try {
      const result = (await getViewStatements(selectedAccount, apiFromDate, apiToDate)) as unknown as ThunkResult

      if (result?.meta?.requestStatus === 'rejected') {
        showError(result.payload) // "Statement Not Found" jaisa backend ka message

        return
      }

      // Kuch backends fail par bhi HTTP 200 dete hain (body me code != 200). Aisa ho to bhi error dikhao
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

  const handleFetchStatements = () => {
    if (!selectedAccount || !isRangeValid) return

    // watch() se hume humesha form ki latest values milti hain
    loadStatements(
      watchedFromDate ? `${watchedFromDate}T00:00:00.000` : '',
      watchedToDate ? `${watchedToDate}T23:59:59.999` : ''
    )
  }

  // Sirf aaj ki date (local) ki transactions. Form ki dates aur unki limits (kal tak) is par lagoo nahi hoti
  const handleTodaysTransactions = () => {
    const today = toInputDate(new Date())

    loadStatements(`${today}T00:00:00.000`, `${today}T23:59:59.999`)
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

  // Card me selected account ka available balance. SIT: availableBalance.amount (+ currency).
  // Dev me availableBalance object nahi aata, wahan flat balance / currency use hote hain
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
                {/* 1. Account Selector (Baki elements ke hisab se auto-grow karega) */}
                <Grid item xs={12} md={3}>
                  <TextField
                    select
                    fullWidth
                    size='small'
                    label='Select Account'
                    value={selectedAccount}
                    onChange={handleAccountChange}
                    disabled={isLoading}
                  >
                    {statementAccounts.map(acc => (
                      <MenuItem key={acc.iban} value={acc.iban}>
                        {acc.accountNumber}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                {/* 2. From Date Input (Compact aur perfectly auto-sized) */}
                <Grid item xs={12} sm={6} md={2}>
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

                {/* 3. To Date Input (Compact aur perfectly auto-sized) */}
                <Grid item xs={12} sm={6} md={2}>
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

                {/* 4. Button (Auto-adjusts according to contents) */}
                <Grid item xs={12} sm={6} md={2.5}>
                  <Button
                    variant='contained'
                    color='primary'
                    onClick={handleFetchStatements}
                    disabled={!selectedAccount || !isRangeValid || isLoading}
                    fullWidth // Apne section ki poori width automatic occupy karega
                    sx={{
                      height: '40px', // Small inputs ke sath match karne ke liye perfect height
                      whiteSpace: 'nowrap',
                      textTransform: 'none',
                      fontWeight: 'bold'
                    }}
                  >
                    Get Statements
                  </Button>
                </Grid>

                {/* 5. Sirf aaj ki transactions */}
                <Grid item xs={12} sm={6} md={2.5}>
                  <Button
                    variant='outlined'
                    color='primary'
                    onClick={handleTodaysTransactions}
                    disabled={!selectedAccount || isLoading}
                    fullWidth
                    sx={{
                      height: '40px',
                      whiteSpace: 'nowrap',
                      textTransform: 'none',
                      fontWeight: 'bold'
                    }}
                  >
                    Today&apos;s Transactions
                  </Button>
                </Grid>
              </Grid>
            )}

            {/* {selectedAccount && (
              <Typography variant='body2' sx={{ mt: 2, fontWeight:600, fontFamily: 'monospace' }}>
                Account Number: {selectedAccount}
              </Typography>
            )} */}
          </Box>
          <Divider sx={{ my: 2 }} />
        </Grid>

        {/* API fail (maslan Statement Not Found): UI ki jagah sirf backend ka message */}
        {fetchState.status === 'error' && (
          <Grid item xs={12}>
            <Typography variant='body1' color='text.secondary' align='center' sx={{ py: 6 }}>
              {fetchState.message}
            </Typography>
          </Grid>
        )}

        {/* UI sirf API success par (URL wale flow me hamesha) */}



        {/* Yahan pe statement ki complete UI show hogi */}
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
                  {/* Zyada rows aane par table apni height tak rehta hai aur andar scroll hota hai, header upar chipka rehta hai */}
                  <TableContainer sx={{ maxHeight: STATEMENT_TABLE_MAX_HEIGHT, overflowY: 'auto' }}>
                    <Table stickyHeader>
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
        {/* Yahan pe statement ki complete UI show hogi */}
      </Grid>
    </Container>
  )
}

Page.acl = {
  action: 'itsHaveAccess',
  subject: 'corporate-account-statement-view-statement-page'
}

export default Page

import React, { useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Divider,
  Chip,
  IconButton,
  Tooltip,
  Skeleton,
  Avatar,
  Stack,
  Snackbar,
  Button,
  Alert,
  FormControl,
  Select,
  MenuItem
} from '@mui/material'
import type { SelectChangeEvent } from '@mui/material'

import AccountBalanceIcon from '@mui/icons-material/AccountBalanceOutlined'
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined'
import ContentCopyIcon from '@mui/icons-material/ContentCopyOutlined'
import CheckIcon from '@mui/icons-material/Check'
import ArrowBackIcon from '@mui/icons-material/ArrowBackOutlined'
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineOutlined'
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined'
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined'
import EventOutlinedIcon from '@mui/icons-material/EventOutlined'
import PersonOutlineIcon from '@mui/icons-material/PersonOutlineOutlined'
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined'
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined'
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined'
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined'
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined'
import MonetizationOnOutlinedIcon from '@mui/icons-material/MonetizationOnOutlined'

import { useAuth } from 'src/hooks/useAuth'
import { useDashboard } from 'src/@core/hooks/apps/useDashboard'
import useAccountDetails from 'src/@core/hooks/apps/useAccountDetails'

const STORAGE_KEY = 'selectedAccountNumber'

const STATUS_MAP: Record<string, { label: string; color: 'primary' | 'warning' | 'error' | 'default' }> = {
  active: { label: 'Active', color: 'primary' },
  dormant: { label: 'Dormant', color: 'warning' },
  inactive: { label: 'Inactive', color: 'warning' },
  blocked: { label: 'Blocked', color: 'error' },
  closed: { label: 'Closed', color: 'error' },
  frozen: { label: 'Frozen', color: 'error' }
}

const getStatusMeta = (status?: string) => {
  if (!status) return { label: 'Unknown', color: 'default' as const }
  return STATUS_MAP[status.toLowerCase()] ?? { label: status, color: 'default' as const }
}

const maskAccountNumber = (value: string) => {
  if (!value) return '—'
  const visible = value.slice(-4)
  const masked = value.slice(0, -4).replace(/./g, '•')
  return (masked + visible).match(/.{1,4}/g)?.join(' ') ?? value
}

// Currency account se aati hai (SIT). Dev me nahi aati, to sirf raqam dikhate hain, USD farz nahi karte
const formatMoney = (amount: number | string | null | undefined, currency?: string) => {
  const value = Number(amount) || 0

  if (currency) {
    try {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value)
    } catch {
      // Ghalat/ghair maroof currency code
    }
  }

  const plain = value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  return currency ? `${currency} ${plain}` : plain
}

// '2001-08-06' aur '2026-11-05T10:00:00.000Z' dono chalte hain. UTC isliye ke din aage peeche na ho
const formatDate = (value?: string) => {
  if (!value) return '—'

  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

const Shell = ({ children }: { children: React.ReactNode }) => (
  <Box sx={{ width: '100%', px: { xs: 2, sm: 3, md: 5 }, py: { xs: 3, md: 4 } }}>{children}</Box>
)

const PageHeader = ({ onBack }: { onBack: () => void }) => (
  <Stack direction='row' alignItems='center' spacing={1.5} sx={{ mb: 3 }}>
    <IconButton size='small' onClick={onBack} sx={{ border: '1px solid', borderColor: 'divider' }}>
      <ArrowBackIcon fontSize='small' />
    </IconButton>
    <Typography variant='h5' sx={{ fontWeight: 700 }}>
      Account Details
    </Typography>
  </Stack>
)

const InfoRow = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) => (
  <Stack direction='row' spacing={2} alignItems='flex-start' sx={{ py: 1.5 }}>
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 40,
        height: 40,
        borderRadius: '10px',
        bgcolor: 'action.hover',
        color: 'primary.main',
        flexShrink: 0
      }}
    >
      {icon}
    </Box>
    <Box sx={{ minWidth: 0 }}>
      <Typography variant='caption' color='text.secondary' sx={{ display: 'block', lineHeight: 1.4 }}>
        {label}
      </Typography>
      <Typography variant='body1' sx={{ fontWeight: 600, wordBreak: 'break-word' }}>
        {value}
      </Typography>
    </Box>
  </Stack>
)

const StateCard = ({
  icon,
  title,
  description,
  action
}: {
  icon: React.ReactNode
  title: string
  description: string
  action?: React.ReactNode
}) => (
  <Box sx={{ maxWidth: 480, mx: 'auto', mt: { xs: 4, md: 8 } }}>
    <Card variant='outlined' sx={{ borderRadius: 3 }}>
      <CardContent sx={{ textAlign: 'center', py: 6, px: 4 }}>
        {icon}
        <Typography variant='h6' sx={{ mt: 2, mb: 1, fontWeight: 700 }}>
          {title}
        </Typography>
        <Typography variant='body2' color='text.secondary' sx={{ mb: 3 }}>
          {description}
        </Typography>
        {action}
      </CardContent>
    </Card>
  </Box>
)

const Page = () => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const isDetailsView = searchParams.get('view') === 'details'
  const { user } = useAuth()
  const userId = user?.userId
  const { store, getAll } = useDashboard(null)
  const {
    details,
    isLoading: isDetailsLoading,
    error: detailsError,
    fetchDetails,
    clearAll: clearDetails
  } = useAccountDetails()

  // Duplicate accounts (accountNumber ke hisaab se) hata kar
  const availableAccounts = useMemo(() => {
    const seen = new Set<string>()

    return ((store.entities || []) as any[]).filter(acc => {
      const key = String(acc?.accountNumber ?? '')

      if (!key || seen.has(key)) return false

      seen.add(key)

      return true
    })
  }, [store.entities])

  const [selectedNumber, setSelectedNumber] = useState('')
  const [ready, setReady] = useState(false)
  const [numberRevealed, setNumberRevealed] = useState(false)
  const [copied, setCopied] = useState(false)

  // Direct/refresh par accounts na hon to khud mangwa lete hain
  useEffect(() => {
    if (userId && !(store.entities || []).length) getAll(userId)
  }, [userId])

  useEffect(() => {
    return () => {
      clearDetails()
    }
  }, [])

  // Selected account sessionStorage se (drawer ya picker ne rakha tha)
  useEffect(() => {
    if (!isDetailsView) {
      setSelectedNumber('')
      setReady(true)
      return
    }

    let stored = ''
    try {
      stored = sessionStorage.getItem(STORAGE_KEY) ?? ''
    } catch {
      stored = ''
    }

    setSelectedNumber(stored)
    setReady(true)
  }, [isDetailsView])

  // Account ya LOV badalte hi casa/read dobara chalti hai
  useEffect(() => {
    if (!isDetailsView || !selectedNumber || !userId) return

    fetchDetails(userId, selectedNumber).catch(() => undefined)
  }, [isDetailsView, selectedNumber, userId])

  const account = useMemo(
    () => availableAccounts.find(a => String(a.accountNumber) === selectedNumber) || null,
    [availableAccounts, selectedNumber]
  )

  // List API (account) aur read API (details) ko mila kar. Title/type list se, balances/branch read se
  const view = useMemo(() => {
    if (!account) return null

    return {
      title: account.accountTitle || details?.accountTitle || '',
      type: account.accountType || details?.accountType || '',
      accountNumber: String(account.accountNumber),
      iban: account.iban || account.IBAN || details?.iban || '',
      currency: account.currency || details?.currency || '',
      partyId: account.partyId || details?.partyId || '',
      createdDate: account.createdDate || details?.createdDate || '',
      availableBalance: details?.availableBalance ?? (Number(account.balance) || 0)
    }
  }, [account, details])

  const statusMeta = useMemo(() => getStatusMeta(account?.accountStatus || details?.status), [account, details])

  // Accounts abhi load ho rahe hon to intezar (status success/error ho jaye to rukte nahi)
  const waitingForAccounts =
    isDetailsView &&
    !!selectedNumber &&
    availableAccounts.length === 0 &&
    store?.status !== 'success' &&
    store?.status !== 'error'

  const loading = !ready || waitingForAccounts

  const handleSelectAccount = (event: SelectChangeEvent<string>) => {
    const value = event.target.value
    if (!value) return
    try {
      sessionStorage.setItem(STORAGE_KEY, value)
    } catch {
      // sessionStorage unavailable — selectedNumber state phir bhi kaam karta hai
    }
    setSelectedNumber(value)
    router.push(`${pathname}?view=details`)
  }

  // Details page ki apni LOV
  const handleAccountChange = (event: SelectChangeEvent<string>) => {
    const value = event.target.value
    if (!value) return
    try {
      sessionStorage.setItem(STORAGE_KEY, value)
    } catch {
      // ignore
    }
    setNumberRevealed(false)
    setSelectedNumber(value)
  }

  const handleRetryDetails = () => {
    if (userId && selectedNumber) fetchDetails(userId, selectedNumber).catch(() => undefined)
  }

  const handleCopy = async () => {
  if (!account) return;

  // 1. Agar HTTPS ya localhost hai to modern API use karein
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(account.accountNumber);
      setCopied(true);
      return;
    } catch (err) {
      console.error('Clipboard API failed:', err);
    }
  }

  // 2. Fallback: HTTP server ke liye purana tareeqa
  try {
    const textArea = document.createElement('textarea');
    textArea.value = account.accountNumber;
    textArea.style.position = 'fixed'; // Screen scroll hone se bachane ke liye
    textArea.style.left = '-9999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    
    if (successful) {
      setCopied(true);
    }
  } catch (err) {
    console.error('Fallback copy failed:', err);
  }
};

  if (loading) {
    return (
      <Shell>
        <Skeleton variant='text' width={180} height={36} sx={{ mb: 3 }} />
        <Card variant='outlined' sx={{ borderRadius: 3 }}>
          <CardContent sx={{ p: { xs: 3, md: 4 } }}>
            <Stack direction='row' spacing={2} alignItems='center'>
              <Skeleton variant='circular' width={48} height={48} />
              <Box sx={{ flex: 1 }}>
                <Skeleton variant='text' width='30%' height={32} />
                <Skeleton variant='text' width='18%' />
              </Box>
            </Stack>
            <Divider sx={{ my: 3 }} />
            <Grid container spacing={3}>
              {Array.from({ length: 6 }).map((_, i) => (
                <Grid item xs={12} sm={6} key={i}>
                  <Skeleton variant='text' width='40%' />
                  <Skeleton variant='text' width='70%' height={28} />
                </Grid>
              ))}
            </Grid>
          </CardContent>
        </Card>
      </Shell>
    )
  }

  // No account chosen yet (opened from the drawer) — let the user pick one
  if (!isDetailsView) {
    return (
      <Shell>
        <PageHeader onBack={() => router.back()} />
        <Card variant='outlined' sx={{ borderRadius: 3, width: '100%' }}>
          <CardContent sx={{ p: { xs: 3, md: 4 } }}>
            <Stack direction='row' spacing={2} alignItems='center'>
              <Avatar sx={{ bgcolor: 'primary.main', width: 52, height: 52, color: '#f5f5f5' }}>
                <AccountBalanceWalletOutlinedIcon />
              </Avatar>
              <Box>
                <Typography variant='h6' sx={{ fontWeight: 700, lineHeight: 1.3 }}>
                  Select an account
                </Typography>
                <Typography variant='body2' color='text.secondary'>
                  Choose an account below to view its details
                </Typography>
              </Box>
            </Stack>

            <Divider sx={{ my: 3 }} />

            {/* <Typography variant='caption' color='text.secondary'>
              Account
            </Typography> */}
            <FormControl fullWidth sx={{ mt: 0.5 }} disabled={availableAccounts.length === 0}>
              <Select
                displayEmpty
                value=''
                onChange={handleSelectAccount}
                sx={{ fontSize: '1.05rem', fontWeight: 600, '& .MuiSelect-select': { py: 1.5 } }}
                MenuProps={{ PaperProps: { style: { maxHeight: 320 } } }}
                renderValue={() => (
                  <Typography component='span' sx={{ fontSize: '1.05rem', color: 'text.disabled' }}>
                    Choose an account
                  </Typography>
                )}
              >
                {availableAccounts.length === 0 && (
                  <MenuItem value='' disabled sx={{ fontSize: '1.05rem' }}>
                    No accounts available
                  </MenuItem>
                )}
                {availableAccounts.map(acc => (
                  <MenuItem key={acc.accountNumber} value={acc.accountNumber} sx={{ fontSize: '1.05rem' }}>
                    {/* {acc.accountTitle} — {acc.accountNumber} */}
                    {acc.accountNumber}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </CardContent>
        </Card>
      </Shell>
    )
  }

  const accountSelect = (
    <Card variant='outlined' sx={{ borderRadius: 3, width: '100%', mb: 3 }}>
      <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
        <Typography variant='caption' color='text.secondary'>
          Account
        </Typography>
        <FormControl fullWidth sx={{ mt: 0.5 }} disabled={availableAccounts.length === 0}>
          <Select
            displayEmpty
            value={account ? selectedNumber : ''}
            onChange={handleAccountChange}
            sx={{ fontSize: '1.05rem', fontWeight: 600, '& .MuiSelect-select': { py: 1.5 } }}
            MenuProps={{ PaperProps: { style: { maxHeight: 320 } } }}
            renderValue={value => {
              const selected = availableAccounts.find(a => String(a.accountNumber) === value)

              return (
                <Typography
                  component='span'
                  sx={{ fontSize: '1.05rem', fontWeight: 600, color: selected ? 'text.primary' : 'text.disabled' }}
                >
                  {selected ? `${selected.accountTitle} — ${selected.accountNumber}` : 'Choose an account'}
                </Typography>
              )
            }}
          >
            {availableAccounts.length === 0 && (
              <MenuItem value='' disabled sx={{ fontSize: '1.05rem' }}>
                No accounts available
              </MenuItem>
            )}
            {availableAccounts.map(acc => (
              <MenuItem key={acc.accountNumber} value={String(acc.accountNumber)} sx={{ fontSize: '1.05rem', fontWeight: 600 }}>
                {acc.accountTitle} — {acc.accountNumber}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </CardContent>
    </Card>
  )

  if (!account || !view) {
    return (
      <Shell>
        <PageHeader onBack={() => router.back()} />
        {accountSelect}
        <StateCard
          icon={<ErrorOutlineIcon sx={{ fontSize: 48, color: 'text.disabled' }} />}
          title='Account not found'
          description="We couldn't find that account. It may have been moved, or the link is out of date."
          action={
            <Button variant='outlined' startIcon={<ArrowBackIcon />} onClick={() => router.back()}>
              Back to dashboard
            </Button>
          }
        />
      </Shell>
    )
  }

  // Sirf wahi rows jin ki value response me aayi ho. Dev me ye nahi aatin to rows chhup jati hain
  const moneyRows = [
    { label: 'Current balance', value: details?.currentBalance },
    { label: 'Unclear funds', value: details?.unclearFund },
    { label: 'Funds advance limit', value: details?.fundsAdvanceLimit },
    { label: 'Lien amount', value: details?.lienAmount },
    { label: 'Average balance', value: details?.averageBalance }
  ].filter(row => row.value !== null && row.value !== undefined)

  return (
    <Shell>
      <PageHeader onBack={() => router.back()} />

      {accountSelect}

      <Card variant='outlined' sx={{ borderRadius: 3, width: '100%' }}>
        <CardContent sx={{ p: { xs: 3, md: 4 } }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            alignItems={{ xs: 'flex-start', sm: 'center' }}
            justifyContent='space-between'
          >
            <Stack direction='row' spacing={2} alignItems='center'>
              <Avatar sx={{ bgcolor: 'primary.main', width: 52, height: 52, color: '#f5f5f5' }}>
                <AccountBalanceIcon />
              </Avatar>
              <Box>
                <Typography variant='h6' sx={{ fontWeight: 700, lineHeight: 1.3 }}>
                  {view.title}
                </Typography>
                <Typography variant='body2' color='text.secondary'>
                  {view.type} account
                </Typography>
              </Box>
            </Stack>
            <Chip label={statusMeta.label} color={statusMeta.color} size='small' sx={{ fontWeight: 600, px: 0.5 }} />
          </Stack>

          <Divider sx={{ my: 3 }} />

          <Grid container spacing={3}>
            <Grid item xs={12} sm={7}>
              <Typography variant='caption' color='text.secondary'>
                Account number
              </Typography>
              <Stack direction='row' spacing={0.5} alignItems='center' sx={{ mt: 0.5 }}>
                <Typography variant='h6' sx={{ fontFamily: 'monospace', letterSpacing: 0.5 }}>
                  {numberRevealed ? view.accountNumber : maskAccountNumber(view.accountNumber)}
                </Typography>
                <Tooltip title={numberRevealed ? 'Hide account number' : 'Show account number'}>
                  <IconButton size='small' onClick={() => setNumberRevealed(prev => !prev)}>
                    {numberRevealed ? <VisibilityOffOutlinedIcon fontSize='small' /> : <VisibilityOutlinedIcon fontSize='small' />}
                  </IconButton>
                </Tooltip>
                <Tooltip title='Copy account number'>
                  <IconButton size='small' onClick={handleCopy}>
                    {copied ? <CheckIcon fontSize='small' color='success' /> : <ContentCopyIcon fontSize='small' />}
                  </IconButton>
                </Tooltip>
              </Stack>
            </Grid>

            <Grid item xs={12} sm={5}>
              <Typography variant='caption' color='text.secondary'>
                Available balance
              </Typography>
              <Typography variant='h5' sx={{ fontWeight: 700, color: 'primary.main', mt: 0.5 }}>
                {formatMoney(view.availableBalance, view.currency)}
              </Typography>
            </Grid>
          </Grid>

          <Divider sx={{ my: 3 }} />

          <Typography variant='subtitle2' color='text.secondary' sx={{ mb: 1, fontWeight: 700 }}>
            Account details
          </Typography>
          <Grid container columnSpacing={4}>
            <Grid item xs={12} sm={6}>
              <InfoRow icon={<CategoryOutlinedIcon fontSize='small' />} label='Account type' value={view.type || '—'} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <InfoRow icon={<BadgeOutlinedIcon fontSize='small' />} label='Account status' value={statusMeta.label} />
            </Grid>
            {view.iban && (
              <Grid item xs={12} sm={6}>
                <InfoRow icon={<CreditCardOutlinedIcon fontSize='small' />} label='IBAN' value={view.iban} />
              </Grid>
            )}
            {view.currency && (
              <Grid item xs={12} sm={6}>
                <InfoRow icon={<MonetizationOnOutlinedIcon fontSize='small' />} label='Currency' value={view.currency} />
              </Grid>
            )}
            <Grid item xs={12} sm={6}>
              <InfoRow icon={<PersonOutlineIcon fontSize='small' />} label='Party ID' value={view.partyId || '—'} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <InfoRow icon={<EventOutlinedIcon fontSize='small' />} label='Account opened' value={formatDate(view.createdDate)} />
            </Grid>
            {details?.branch && (
              <Grid item xs={12} sm={6}>
                <InfoRow icon={<BusinessOutlinedIcon fontSize='small' />} label='Branch' value={details.branch} />
              </Grid>
            )}
          </Grid>

          {/* casa/read ka jawab: balances. Load hote waqt skeleton, fail ho to retry */}
          {(isDetailsLoading || moneyRows.length > 0 || detailsError) && (
            <>
              <Divider sx={{ my: 3 }} />

              <Typography variant='subtitle2' color='text.secondary' sx={{ mb: 1, fontWeight: 700 }}>
                Balances
              </Typography>

              {isDetailsLoading && (
                <Grid container columnSpacing={4}>
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Grid item xs={12} sm={6} key={i}>
                      <Skeleton variant='text' width='40%' />
                      <Skeleton variant='text' width='60%' height={28} />
                    </Grid>
                  ))}
                </Grid>
              )}

              {!isDetailsLoading && detailsError && (
                <Alert
                  severity='warning'
                  action={
                    <Button color='inherit' size='small' onClick={handleRetryDetails}>
                      Retry
                    </Button>
                  }
                >
                  {detailsError}
                </Alert>
              )}

              {!isDetailsLoading && !detailsError && (
                <Grid container columnSpacing={4}>
                  {moneyRows.map(row => (
                    <Grid item xs={12} sm={6} key={row.label}>
                      <InfoRow
                        icon={<PaymentsOutlinedIcon fontSize='small' />}
                        label={row.label}
                        value={formatMoney(row.value, view.currency)}
                      />
                    </Grid>
                  ))}
                </Grid>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Snackbar
        open={copied}
        autoHideDuration={2000}
        onClose={() => setCopied(false)}
        message='Account number copied'
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </Shell>
  )
}

Page.acl = {
  action: 'itsHaveAccess',
  subject: 'corporate-account-account-details-page'
}

export default Page
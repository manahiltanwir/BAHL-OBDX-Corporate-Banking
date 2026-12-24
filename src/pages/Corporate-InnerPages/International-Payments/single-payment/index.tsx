import React, { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { styled, useTheme, alpha } from '@mui/material/styles'
import { Alert, Box, Button, Card, Chip, Divider, Grid, IconButton, InputAdornment, MenuItem, TextField, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import SendIcon from '@mui/icons-material/Send'
import AccountBalanceIcon from '@mui/icons-material/AccountBalance'
import PersonOutlineIcon from '@mui/icons-material/PersonOutline'
import PaymentsIcon from '@mui/icons-material/Payments'
import NotesIcon from '@mui/icons-material/Notes'
import SwapHorizIcon from '@mui/icons-material/SwapHoriz'
import AttachFileIcon from '@mui/icons-material/AttachFile'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import LoadingButton from '@mui/lab/LoadingButton'
import { useAuth } from 'src/hooks/useAuth'
import { useDashboard } from 'src/@core/hooks/apps/useDashboard'
import useOfttSinglePayment from 'src/@core/hooks/apps/useOfttSinglePayment'
import { TransferFromAccount } from 'src/types/apps/internalFundTrasnfer'
import useCurrencyExchangeRate from 'src/@core/hooks/apps/useCurrencyExchangeRate'
import { getEquivalentAmount, formatRate } from 'src/@core/utils/exchangeRates'
import {
  ATTACHMENT_RULES,
  fileToBase64,
  getFileExtension,
  getUploadFileName,
  validateAttachment
} from 'src/@core/utils/paymentAttachments'

interface SinglePaymentForm {
  transferFrom: string // account number
  amount: string // transaction currency me
  currency: string // transaction currency
  remarks: string
  paymentMode: string
}

const REMARKS_MAX_LENGTH = 140

// Account record me currency na ho to ye maani jati hai
const DEFAULT_ACCOUNT_CURRENCY = 'USD'

const emptyForm: SinglePaymentForm = {
  transferFrom: '',
  amount: '',
  currency: 'usd',
  remarks: '',
  paymentMode: 'Instruction'
}

const currencyOptions = [
  { value: 'usd', label: 'USD' },
  { value: 'eur', label: 'EUR' },
  { value: 'gbp', label: 'GBP' }
]

const StyledFormCard = styled(Card)(({ theme }) => ({
  padding: theme.spacing(4.25),
  borderRadius: theme.shape.borderRadius * 2,
  boxShadow: theme.shadows[2]
}))

const StyledSectionTitle = styled(Typography)(({ theme }) => ({
  fontSize: '0.8125rem',
  textTransform: 'uppercase',
  letterSpacing: '0.75px',
  color: theme.palette.text.secondary,
  fontWeight: 700,
  marginBottom: theme.spacing(3),
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1)
}))

const StyledAmountField = styled(TextField)({
  '& input[type=number]': {
    MozAppearance: 'textfield'
  },
  '& input[type=number]::-webkit-outer-spin-button': {
    WebkitAppearance: 'none',
    margin: 0
  },
  '& input[type=number]::-webkit-inner-spin-button': {
    WebkitAppearance: 'none',
    margin: 0
  }
})

const Page = () => {
  const router = useRouter()
  const theme = useTheme()

  const {
    user: { userId }
  } = useAuth()
  const { getAll, store: accountStore } = useDashboard(null)

  // Payment ID aur attachments store me rehte hain, is liye review se wapas aane par bhi milte hain
  const {
    paymentId,
    paymentIdStatus,
    attachments,
    generatePaymentId,
    uploadAttachment,
    deleteAttachment,
    resetPayment
  } = useOfttSinglePayment()

  const [form, setForm] = useState<SinglePaymentForm>(emptyForm)
  const [submitting, setSubmitting] = useState(false)
  const [attachmentError, setAttachmentError] = useState('')
  const [attachmentProcessing, setAttachmentProcessing] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const initRef = useRef(false)

  // Transfer From ke accounts
  useEffect(() => {
    if (userId) getAll(userId)
  }, [userId])

  // Page khulte hi Payment ID banti hai.
  // Query me data ho (Edit Details se wapsi) to form bhar do aur wohi payment rakho, warna naya payment shuru karo
  useEffect(() => {
    if (!router.isReady || initRef.current) return

    initRef.current = true

    const saved = typeof router.query.data === 'string' ? router.query.data : ''

    if (saved) {
      try {
        const parsed = JSON.parse(decodeURIComponent(saved)) as Record<string, unknown>

        setForm(prev => {
          const next: Record<string, unknown> = { ...prev }

          Object.keys(emptyForm).forEach(key => {
            if (typeof parsed[key] === 'string') next[key] = parsed[key]
          })

          return next as unknown as SinglePaymentForm
        })
      } catch {
        resetPayment()
      }
    } else {
      resetPayment()
    }

    generatePaymentId().catch(() => undefined)
  }, [router.isReady])

  const accounts = (accountStore?.entities ?? []) as TransferFromAccount[]
  const isAccountsLoading = accountStore?.status === 'pending'

  // Selected account, uska title aur currency
  const fromAccount = accounts.find(account => account.accountNumber === form.transferFrom)
  const accountTitle = fromAccount?.accountTitle ?? ''
  const accountCurrency = String(
    (fromAccount as any)?.currency || (fromAccount as any)?.availableBalance?.currency || DEFAULT_ACCOUNT_CURRENCY
  ).toUpperCase()

  // Rate: 1 transaction currency = kitni account currency. Equivalent amount account currency me
  const transactionCurrency = form.currency.toUpperCase()
  const { exchangeRate, isRateLoading } = useCurrencyExchangeRate(accountCurrency, transactionCurrency)
  const equivalentAmount = getEquivalentAmount(Number(form.amount), exchangeRate)

  const isAmountInvalid = form.amount !== '' && Number(form.amount) <= 0

  const isFormValid =
    form.transferFrom !== '' &&
    Number(form.amount) > 0 &&
    exchangeRate !== null &&
    !attachmentProcessing &&
    Boolean(paymentId)

  const handleFieldChange = (field: keyof SinglePaymentForm) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm(prev => ({ ...prev, [field]: event.target.value }))
  }

  // Amount negative nahi ho sakta: type, paste aur change teeno par rok
  const handleAmountChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value

    if (value.includes('-')) return
    setForm(prev => ({ ...prev, amount: value }))
  }

  const handleAmountKeyDown = (event: React.KeyboardEvent) => {
    if (['-', '+', 'e', 'E'].includes(event.key)) event.preventDefault()
  }

  const handleAmountPaste = (event: React.ClipboardEvent) => {
    if (!/^\d*\.?\d*$/.test(event.clipboardData.getData('text').trim())) event.preventDefault()
  }

  // Field chhorne par amount 2 decimals me
  const handleAmountBlur = () => {
    if (form.amount === '' || isNaN(Number(form.amount))) return

    setForm(prev => ({ ...prev, amount: Number(prev.amount).toFixed(2) }))
  }

  // Har file chunte hi upload hoti hai
  const handleAttachmentSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target
    const file = input.files?.[0]

    input.value = '' // taake wohi file hata kar dobara chun sakein
    if (!file || attachmentProcessing || !paymentId) return

    const validationError = validateAttachment(
      file,
      attachments.map(item => ({ name: item.fileName }))
    )

    if (validationError) {
      setAttachmentError(validationError)

      return
    }

    setAttachmentError('')
    setAttachmentProcessing(true)

    try {
      const base64 = await fileToBase64(file)

      await uploadAttachment({
        paymentId,
        fileName: getUploadFileName(file.name),
        document: base64
      })
    } catch (error) {
      // API ka toast slice dikhata hai, yahan sirf file ki kharabi (maslan kharab image)
      if (error instanceof Error) setAttachmentError(error.message)
    } finally {
      setAttachmentProcessing(false)
    }
  }

  const handleAttachmentRemove = async (attachmentId: number) => {
    if (attachmentProcessing) return

    setAttachmentError('')
    setAttachmentProcessing(true)

    try {
      await deleteAttachment(attachmentId)
    } catch {
      // Toast slice me dikhta hai, file list me hi rehti hai
    } finally {
      setAttachmentProcessing(false)
    }
  }

  const handleCancel = () => {
    router.push('/corporate-dashboard')
  }

  // Form ka data query me review page ko bhejte hain
  const handleReview = async () => {
    if (!isFormValid) return

    setSubmitting(true)

    try {
      await router.push({
        pathname: '/Corporate-InnerPages/International-Payments/single-payment/review-single-payment',
        query: {
          data: encodeURIComponent(
            JSON.stringify({
              ...form,
              remarks: form.remarks.trim(),
              attachments: attachments.map(item => item.fileName),
              transferFromTitle: accountTitle,
              accountCurrency,
              exchangeRate,
              equivalentAmount
            })
          )
        }
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Grid container spacing={6}>
      {/* Header */}
      <Grid item xs={12}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Button
            startIcon={<ArrowBackIcon fontSize='small' />}
            onClick={handleCancel}
            sx={{ color: 'text.secondary' }}
          >
            Back
          </Button>
          <Typography variant='h5' sx={{ fontWeight: 700 }}>
            Single Payment
          </Typography>
        </Box>
      </Grid>

      {/* Payment ID na ban sake to retry */}
      {paymentIdStatus === 'error' && (
        <Grid item xs={12}>
          <Alert
            severity='error'
            action={
              <Button color='inherit' size='small' onClick={() => generatePaymentId().catch(() => undefined)}>
                Retry
              </Button>
            }
          >
            Unable to start the payment. Please retry.
          </Alert>
        </Grid>
      )}

      {/* Amount */}
      <Grid item xs={12}>
        <StyledFormCard
          sx={{
            background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.08)} 0%, ${alpha(theme.palette.primary.main, 0.02)} 100%)`,
            border: `1px solid ${alpha(theme.palette.primary.main, 0.25)}`
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                bgcolor: 'primary.main',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <PaymentsIcon sx={{ color: '#fff', fontSize: 22 }} />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 700 }}>How much are you sending?</Typography>
              <Typography variant='caption' color='text.secondary'>
                Enter the amount and select the currency for this transfer
              </Typography>
            </Box>
          </Box>

          <Grid container spacing={3} alignItems='center'>
            <Grid item xs={12} sm={4}>
              <TextField
                select
                fullWidth
                label='Transaction Currency'
                value={form.currency}
                onChange={handleFieldChange('currency')}
              >
                {currencyOptions.map(option => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={8}>
              <StyledAmountField
                fullWidth
                type='number'
                label='Transaction Amount'
                placeholder='0.00'
                value={form.amount}
                onChange={handleAmountChange}
                onKeyDown={handleAmountKeyDown}
                onPaste={handleAmountPaste}
                onBlur={handleAmountBlur}
                inputProps={{ min: 0, step: 'any' }}
                error={isAmountInvalid}
                helperText={isAmountInvalid ? 'Amount must be greater than 0' : ' '}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position='start'>
                      <Typography sx={{ fontWeight: 700, color: 'primary.main' }}>{transactionCurrency}</Typography>
                    </InputAdornment>
                  )
                }}
                sx={{ '& .MuiInputBase-input': { fontSize: '1.5rem', fontWeight: 700 } }}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size='small'
                label='Exchange Rate'
                value={formatRate(exchangeRate)}
                disabled
                InputLabelProps={{ shrink: true }}
                helperText={
                  isRateLoading
                    ? 'Fetching rate...'
                    : exchangeRate !== null
                      ? `1 ${transactionCurrency} = ${formatRate(exchangeRate)} ${accountCurrency}`
                      : 'Rate not available for this currency'
                }
                InputProps={{
                  startAdornment: (
                    <InputAdornment position='start'>
                      <SwapHorizIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                    </InputAdornment>
                  )
                }}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size='small'
                label='Equivalent Amount'
                value={
                  equivalentAmount !== null
                    ? equivalentAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                    : '—'
                }
                disabled
                InputLabelProps={{ shrink: true }}
                helperText={`Amount in ${accountCurrency} (account currency)`}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position='start'>
                      <Typography sx={{ fontWeight: 700, color: 'text.secondary' }}>{accountCurrency}</Typography>
                    </InputAdornment>
                  )
                }}
              />
            </Grid>
          </Grid>
        </StyledFormCard>
      </Grid>

      {/* Transfer From */}
      <Grid item xs={12}>
        <StyledFormCard>
          <StyledSectionTitle>
            <AccountBalanceIcon sx={{ fontSize: 18 }} />
            Transfer From
          </StyledSectionTitle>

          <Grid container spacing={3} alignItems='center'>
            <Grid item xs={12} sm={8}>
              <TextField
                select
                fullWidth
                size='small'
                label='Transfer From'
                value={form.transferFrom}
                onChange={handleFieldChange('transferFrom')}
                disabled={isAccountsLoading}
                InputLabelProps={{ shrink: true }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position='start'>
                      <AccountBalanceIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                    </InputAdornment>
                  )
                }}
              >
                {accounts.length === 0 ? (
                  <MenuItem disabled value=''>
                    {isAccountsLoading ? 'Loading accounts...' : 'No accounts found'}
                  </MenuItem>
                ) : (
                  accounts.map(account => (
                    <MenuItem key={account.accountNumber} value={account.accountNumber}>
                      {account.accountNumber} ({account.accountTitle}- {account.accountType})
                    </MenuItem>
                  ))
                )}
              </TextField>
            </Grid>

            <Grid item xs={12} sm={4}>
              <Box
                sx={{
                  height: '40px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'flex-end',
                  px: 1.5,
                  borderRadius: 1,
                  bgcolor: alpha(theme.palette.primary.main, 0.08),
                  border: `1px solid ${alpha(theme.palette.primary.main, 0.25)}`
                }}
              >
                <Typography variant='caption' color='text.secondary' sx={{ lineHeight: 1.2 }}>
                  Available Balance
                </Typography>
                <Typography sx={{ fontWeight: 700, color: 'primary.main', lineHeight: 1.2 }}>
                  {fromAccount ? `${fromAccount.currency ?? DEFAULT_ACCOUNT_CURRENCY} ${fromAccount.balance}` : '—'}
                </Typography>
              </Box>
            </Grid>

            <Grid item xs={12} sm={8}>
              <TextField
                fullWidth
                size='small'
                label='Account Title'
                value={accountTitle}
                disabled
                InputLabelProps={{ shrink: true }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position='start'>
                      <PersonOutlineIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                    </InputAdornment>
                  )
                }}
              />
            </Grid>
          </Grid>
        </StyledFormCard>
      </Grid>

      {/* Payment Details */}
      <Grid item xs={12}>
        <StyledFormCard>
          <StyledSectionTitle>
            <NotesIcon sx={{ fontSize: 18 }} />
            Payment Details
          </StyledSectionTitle>

          <Grid container spacing={3}>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                size='small'
                label='Mode of Payment'
                value={form.paymentMode}
                disabled
                InputLabelProps={{ shrink: true }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position='start'>
                      <PaymentsIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                    </InputAdornment>
                  )
                }}
              />
            </Grid>

            <Grid item xs={12} sm={8}>
              <TextField
                fullWidth
                size='small'
                label='Remarks'
                placeholder='Enter remarks (optional)'
                value={form.remarks}
                onChange={handleFieldChange('remarks')}
                InputLabelProps={{ shrink: true }}
                inputProps={{ maxLength: REMARKS_MAX_LENGTH }}
                helperText={`${form.remarks.length}/${REMARKS_MAX_LENGTH}`}
              />
            </Grid>
          </Grid>
        </StyledFormCard>
      </Grid>

      {/* Attachments (optional) */}
      <Grid item xs={12}>
        <StyledFormCard>
          <StyledSectionTitle>
            <AttachFileIcon sx={{ fontSize: 18 }} />
            Attachments
          </StyledSectionTitle>

          <input
            ref={fileInputRef}
            type='file'
            hidden
            accept='.png,.jpg,.jpeg,image/png,image/jpeg'
            onChange={handleAttachmentSelect}
          />

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <LoadingButton
              variant='outlined'
              startIcon={<AttachFileIcon fontSize='small' />}
              loading={attachmentProcessing}
              loadingPosition='start'
              disabled={attachments.length >= ATTACHMENT_RULES.maxFiles || !paymentId}
              onClick={() => fileInputRef.current?.click()}
            >
              Attach File
            </LoadingButton>
            <Typography variant='caption' color='text.secondary'>
              PNG, JPG or JPEG, up to {ATTACHMENT_RULES.maxBytes / (1024 * 1024)} MB each · {attachments.length}/
              {ATTACHMENT_RULES.maxFiles} files
            </Typography>
          </Box>

          {attachmentError && (
            <Alert severity='error' sx={{ mt: 2 }} onClose={() => setAttachmentError('')}>
              {attachmentError}
            </Alert>
          )}

          {attachments.length > 0 && (
            <Box sx={{ mt: 2 }}>
              {attachments.map((item, index) => (
                <React.Fragment key={item.attachmentId}>
                  {index > 0 && <Divider />}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1 }}>
                    <Typography variant='body2' color='text.secondary' sx={{ width: 24, flexShrink: 0 }}>
                      {index + 1}.
                    </Typography>
                    <Typography variant='body2' sx={{ flex: 1, minWidth: 0, fontWeight: 600, wordBreak: 'break-all' }}>
                      {item.fileName}
                    </Typography>
                    <Chip size='small' variant='outlined' label={getFileExtension(item.fileName).toUpperCase()} />
                    <IconButton
                      size='small'
                      aria-label={`Remove ${item.fileName}`}
                      disabled={attachmentProcessing}
                      onClick={() => handleAttachmentRemove(item.attachmentId)}
                    >
                      <DeleteOutlineIcon fontSize='small' />
                    </IconButton>
                  </Box>
                </React.Fragment>
              ))}
            </Box>
          )}
        </StyledFormCard>
      </Grid>

      {/* Actions */}
      <Grid item xs={12}>
        <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'flex-end' }}>
          <Button variant='outlined' sx={{ borderColor: 'divider', color: 'text.primary' }} onClick={handleCancel}>
            Cancel
          </Button>

          <LoadingButton
            variant='contained'
            loadingPosition='end'
            loading={submitting}
            disabled={!isFormValid}
            startIcon={<SendIcon fontSize='small' />}
            onClick={handleReview}
          >
            Review Transfer
          </LoadingButton>
        </Box>
      </Grid>
    </Grid>
  )
}

Page.acl = {
  action: 'itsHaveAccess',
  subject: 'international-payments-single-payment-page'
}

export default Page
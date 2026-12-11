import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { styled, useTheme, alpha } from '@mui/material/styles'
import { Alert, Box, Button, Card, Chip, Divider, Grid, IconButton, InputAdornment, MenuItem, Tab, Tabs, TextField, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import SendIcon from '@mui/icons-material/Send'
import AccountBalanceIcon from '@mui/icons-material/AccountBalance'
import CreditCardIcon from '@mui/icons-material/CreditCard'
import PersonOutlineIcon from '@mui/icons-material/PersonOutline'
import PublicIcon from '@mui/icons-material/Public'
import CategoryIcon from '@mui/icons-material/Category'
import GroupsIcon from '@mui/icons-material/Groups'
import PaymentsIcon from '@mui/icons-material/Payments'
import NotesIcon from '@mui/icons-material/Notes'
import SwapHorizIcon from '@mui/icons-material/SwapHoriz'
import AttachFileIcon from '@mui/icons-material/AttachFile'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import LoadingButton from '@mui/lab/LoadingButton'
import { useAuth } from 'src/hooks/useAuth'
import { useDashboard } from 'src/@core/hooks/apps/useDashboard'
import { countryOptions, purposeOptions, normalizeCountry } from 'src/@core/utils/ofttPayment'
import useOfttBeneficiary from 'src/@core/hooks/apps/useOfttBeneficiary'
import { TransferFromAccount } from 'src/types/apps/internalFundTrasnfer'
import { getExchangeRate, getEquivalentAmount, formatRate } from 'src/@core/utils/exchangeRates'
import {
  ATTACHMENT_RULES,
  fileToBase64,
  getFileExtension,
  getUploadFileName,
  validateAttachment
} from 'src/@core/utils/paymentAttachments'
import useOfttSinglePayment from 'src/@core/hooks/apps/useOfttSinglePayment'

interface SinglePaymentForm {
  transferFrom: string
  transferFromLabel: string
  beneficiaryMode: 'existing' | 'new'
  selectedBeneficiaryId: string
  beneficiaryBank: string
  beneficiaryAccountNumber: string
  amount: string
  currency: string
  beneficiaryName: string
  country: string
  purpose: string
  relationship: string
  remarks: string
  paymentMode: string
  // Address fields
  department: string
  subDepartment: string
  streetName: string
  buildingNumber: string
  buildingName: string
  floor: string
  postBox: string
  room: string
  postCode: string
  townName: string
  townLocationName: string
  districtName: string
  countrySubdivision: string
}

const DEFAULT_PAYMENT_MODE = 'Instruction'
const REMARKS_MAX_LENGTH = 140
// Base currency USD hai. Account ki currency record me na ho (dev environment) to ye maani jati hai
const DEFAULT_ACCOUNT_CURRENCY = 'USD'

const emptyForm: SinglePaymentForm = {
  transferFrom: '',
  transferFromLabel: '',
  beneficiaryMode: 'existing',
  selectedBeneficiaryId: '',
  beneficiaryBank: '',
  beneficiaryAccountNumber: '',
  amount: '',
  currency: 'usd',
  beneficiaryName: '',
  country: '',
  purpose: '',
  relationship: '',
  remarks: '',
  paymentMode: DEFAULT_PAYMENT_MODE,
  department: '',
  subDepartment: '',
  streetName: '',
  buildingNumber: '',
  buildingName: '',
  floor: '',
  postBox: '',
  room: '',
  postCode: '',
  townName: '',
  townLocationName: '',
  districtName: '',
  countrySubdivision: ''
}

const emptyBeneficiaryFields = {
  selectedBeneficiaryId: '',
  beneficiaryBank: '',
  beneficiaryAccountNumber: '',
  beneficiaryName: '',
  country: '',
  purpose: '',
  relationship: '',
  department: '',
  subDepartment: '',
  streetName: '',
  buildingNumber: '',
  buildingName: '',
  floor: '',
  postBox: '',
  room: '',
  postCode: '',
  townName: '',
  townLocationName: '',
  districtName: '',
  countrySubdivision: ''
}

const bankOptions = [
  { value: 'hbl', label: 'HBL - Habib Bank Limited' },
  { value: 'ubl', label: 'UBL - United Bank Limited' },
  { value: 'mcb', label: 'MCB Bank' },
  { value: 'abl', label: 'Allied Bank Limited' },
  { value: 'meezan', label: 'Meezan Bank' },
  { value: 'bafl', label: 'Bank Alfalah' },
  { value: 'other', label: 'Other Bank' }
]

const relationshipOptions = [
  { value: 'brother', label: 'Brother' },
  { value: 'sister', label: 'Sister' },
  { value: 'father', label: 'Father' },
  { value: 'mother', label: 'Mother' },
  { value: 'son', label: 'Son' },
  { value: 'daughter', label: 'Daughter' },
  { value: 'spouse', label: 'Spouse' },
  { value: 'friend', label: 'Friend' },
  { value: 'business-partner', label: 'Business Partner' },
  { value: 'other', label: 'Other' }
]

// const savedBeneficiaries = [
//   {
//     value: 'ben-001',
//     name: 'Ali Raza',
//     bank: 'hbl',
//     accountNumber: 'PK36XXXX0000001234560001',
//     country: 'ae',
//     purpose: 'family-support',
//     relationship: 'brother',
//     department: '',
//     subDepartment: '',
//     streetName: 'Al Wasl Road',
//     buildingNumber: '12',
//     buildingName: 'Al Wasl Tower',
//     floor: '4',
//     postBox: '11552',
//     room: '',
//     postCode: '00000',
//     townName: 'Dubai',
//     townLocationName: '',
//     districtName: 'Jumeirah',
//     countrySubdivision: 'Dubai'
//   },
//   {
//     value: 'ben-002',
//     name: 'Sara Khan',
//     bank: 'ubl',
//     accountNumber: 'PK71XXXX0000009876540002',
//     country: 'uk',
//     purpose: 'education',
//     relationship: 'daughter',
//     department: '',
//     subDepartment: '',
//     streetName: 'Baker Street',
//     buildingNumber: '221',
//     buildingName: '',
//     floor: '',
//     postBox: '',
//     room: '',
//     postCode: 'NW1 6XE',
//     townName: 'London',
//     townLocationName: '',
//     districtName: 'Westminster',
//     countrySubdivision: 'England'
//   },
//   {
//     value: 'ben-003',
//     name: 'Ahmed Hussain',
//     bank: 'meezan',
//     accountNumber: 'PK14XXXX0000004567890003',
//     country: 'sa',
//     purpose: 'medical',
//     relationship: 'father',
//     department: '',
//     subDepartment: '',
//     streetName: 'King Fahd Road',
//     buildingNumber: '55',
//     buildingName: '',
//     floor: '',
//     postBox: '7897',
//     room: '',
//     postCode: '12211',
//     townName: 'Riyadh',
//     townLocationName: '',
//     districtName: 'Al Olaya',
//     countrySubdivision: 'Riyadh Province'
//   }
// ]

const currencyOptions = [
  { value: 'usd', label: 'USD' },
  { value: 'eur', label: 'EUR' },
  { value: 'gbp', label: 'GBP' }
]

// const currencyOptions = [
//   { value: 'pkr', label: 'PKR' },
//   { value: 'usd', label: 'USD' },
//   { value: 'aed', label: 'AED' },
//   { value: 'sar', label: 'SAR' },
//   { value: 'gbp', label: 'GBP' }
// ]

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

  useEffect(() => {
    if (userId) getAll(userId)
  }, [userId])

  const { beneficiaries, isListLoading, fetchBeneficiaries } = useOfttBeneficiary()

useEffect(() => {
  fetchBeneficiaries().catch(() => undefined)
}, [])

const savedBeneficiaries = useMemo(
  () =>
    beneficiaries.map(item => ({
      value: String(item.id),
      name: item.beneficiaryName ?? '',
      bank: item.toBankName ?? '',
      accountNumber: item.accountNumberIban ?? '',
      country: normalizeCountry(item.country),
      purpose: '',
      relationship: '',
      department: item.department ?? '',
      subDepartment: item.subDepartment ?? '',
      streetName: item.streetName ?? '',
      buildingNumber: item.buildingNumber ?? '',
      buildingName: item.buildingName ?? '',
      floor: item.floor ?? '',
      postBox: item.postbox ?? '',
      room: item.room ?? '',
      postCode: item.postCode ?? '',
      townName: item.townName ?? '',
      townLocationName: item.townLocationName ?? '',
      districtName: item.districtName ?? '',
      countrySubdivision: item.countrySubdivision ?? ''
    })),
  [beneficiaries]
)

  // Dashboard ke accounts (duplicate hata kar). Jis account ka IBAN nahi, wo select nahi ho sakta
  const transferFromAccounts = useMemo(() => {
    const list = (accountStore?.entities ?? []) as TransferFromAccount[]
    return list.filter(account => account)
  }, [accountStore?.entities])

  const isAccountsLoading = accountStore?.status === 'pending'

  const [form, setForm] = useState<SinglePaymentForm>(emptyForm)
  const [submitting, setSubmitting] = useState(false)
  const [touched, setTouched] = useState<{ townName?: boolean; country?: boolean }>({})

  // Payment ID aur upload ho chuki attachments store me rehti hain (review se wapas aane par bhi wohi milti hain)
  const {
    paymentId,
    paymentIdStatus,
    attachments,
    generatePaymentId,
    uploadAttachment,
    deleteAttachment,
    resetPayment
  } = useOfttSinglePayment()

  // Attachments (optional). Har file chunte hi upload hoti hai, sirf naam aur extension dikhte hain
  const [attachmentError, setAttachmentError] = useState('')
  const [attachmentProcessing, setAttachmentProcessing] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const initRef = useRef(false)

  // Page khulte hi Payment ID banti hai. Review se "Edit Details" par wapas aayen (query me data ho) to form bhara jata hai
  // aur wohi Payment ID / attachments rehti hain. Naye sire se khulne par pichla payment saaf ho kar nayi ID banti hai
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

  // Selected account se title (account number se hi uthta hai) aur uski currency
  const fromAccount = transferFromAccounts.find(account => account.accountNumber === form.transferFrom)
  const accountTitle = fromAccount?.accountTitle ?? ''
  const accountCurrency = String(
    (fromAccount as any)?.currency || (fromAccount as any)?.availableBalance?.currency || DEFAULT_ACCOUNT_CURRENCY
  ).toUpperCase()

  // Amount account ki currency me likha jata hai. Rate account currency se transaction currency ka hota hai
  // (1 USD = 0.92 EUR), aur Equivalent Amount = amount * rate transaction currency me
  const transactionCurrency = form.currency.toUpperCase()
  const exchangeRate = getExchangeRate(accountCurrency, transactionCurrency)
  const equivalentAmount = getEquivalentAmount(Number(form.amount), exchangeRate)

  const handleFieldChange =
    (field: keyof SinglePaymentForm) => (event: React.ChangeEvent<HTMLInputElement>) => {
      setForm(prev => ({ ...prev, [field]: event.target.value }))
    }

  const handleFieldBlur = (field: 'townName' | 'country') => () => {
    setTouched(prev => ({ ...prev, [field]: true }))
  }

  // const handleTransferFromChange = (event: React.ChangeEvent<HTMLInputElement>) => {
  //   const account = transferFromAccounts.find(item => item.value === event.target.value)

  //   setForm(prev => ({ ...prev, [field]: event.target.value }))
  // }

  const handleBeneficiaryModeChange = (_event: React.SyntheticEvent, newMode: 'existing' | 'new') => {
    setForm(prev => ({
      ...prev,
      beneficiaryMode: newMode,
      ...emptyBeneficiaryFields
    }))
    setTouched({})
  }

  const handleSavedBeneficiaryChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const id = event.target.value
    const beneficiary = savedBeneficiaries.find(item => item.value === id)

    setForm(prev => ({
      ...prev,
      selectedBeneficiaryId: id,
      beneficiaryBank: beneficiary?.bank ?? '',
      beneficiaryAccountNumber: beneficiary?.accountNumber ?? '',
      beneficiaryName: beneficiary?.name ?? '',
      country: beneficiary?.country ?? '',
      purpose: beneficiary?.purpose ?? '',
      relationship: beneficiary?.relationship ?? '',
      department: beneficiary?.department ?? '',
      subDepartment: beneficiary?.subDepartment ?? '',
      streetName: beneficiary?.streetName ?? '',
      buildingNumber: beneficiary?.buildingNumber ?? '',
      buildingName: beneficiary?.buildingName ?? '',
      floor: beneficiary?.floor ?? '',
      postBox: beneficiary?.postBox ?? '',
      room: beneficiary?.room ?? '',
      postCode: beneficiary?.postCode ?? '',
      townName: beneficiary?.townName ?? '',
      townLocationName: beneficiary?.townLocationName ?? '',
      districtName: beneficiary?.districtName ?? '',
      countrySubdivision: beneficiary?.countrySubdivision ?? ''
    }))
  }

  const handleCancel = () => {
        router.push('/corporate-dashboard')
  }

  const isFormValid = () => {
    const beneficiaryOk =
      form.beneficiaryMode === 'existing'
        ? form.selectedBeneficiaryId.trim() !== ''
        : form.beneficiaryBank.trim() !== '' &&
        form.beneficiaryAccountNumber.trim() !== '' &&
        form.beneficiaryName.trim() !== '' &&
        form.country.trim() !== '' &&
        form.country.trim().length <= 2 &&
        form.purpose.trim() !== '' &&
        form.townName.trim() !== '' &&
        form.townName.trim().length <= 35

    return (
      form.transferFrom.trim() !== '' &&
  Number(form.amount) > 0 &&
  exchangeRate !== null &&
  !attachmentProcessing &&
  Boolean(paymentId)
    )
  }

  const handleReview = async () => {
    if (!isFormValid()) {
      setTouched({ townName: true, country: true })
      return
    }

    setSubmitting(true)

    try {
      await router.push({
        pathname: '/Corporate-InnerPages/International-Payments/single-payment/review-single-payment',
        query: {
          data: encodeURIComponent(
            JSON.stringify({
              ...form,
              attachments: attachments.map(item => item.fileName),
              remarks: form.remarks.trim(),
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

  const selectedCurrency = currencyOptions.find(option => option.value === form.currency)?.label ?? ''

  // const selectedTransferFromAccount = transferFromAccounts.find(option => option.value === form.transferFrom)
  const selectedTransferFromAccount = transferFromAccounts.find(account => account.accountNumber === form.transferFrom)
  // Amount negative nahi ho sakta: '-', '+', 'e' type hi nahi hote aur paste se bhi minus nahi ata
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
      const document = await fileToBase64(file)

      // Account LOV se chuna ho to wohi account number jata hai, warna null
      await uploadAttachment({
        paymentId,
        accountNumber: form.transferFrom || null,
        fileName: getUploadFileName(file.name),
        document
      })
    } catch (error) {
      // Server ke error ka toast slice dikha deta hai. Yahan sirf file ki apni kharabi (maslan kharab image) dikhate hain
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
      // Error ka toast slice me dikhta hai, file list me hi rehti hai
    } finally {
      setAttachmentProcessing(false)
    }
  }

  const handleAmountBlur = () => {
    const raw = form.amount
    if (raw === '' || raw === null || isNaN(Number(raw))) return

    const formatted = Number(raw).toFixed(2)
    setForm(prev => ({ ...prev, amount: formatted }))
  }
  return (
    <Grid container spacing={6}>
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
                error={form.amount !== '' && Number(form.amount) <= 0}
                helperText={form.amount !== '' && Number(form.amount) <= 0 ? 'Amount must be greater than 0' : ' '}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position='start'>
                      <Typography sx={{ fontWeight: 700, color: 'primary.main' }}>
                        {accountCurrency}
                      </Typography>
                    </InputAdornment>
                  )
                }}
                sx={{
                  '& .MuiInputBase-input': { fontSize: '1.5rem', fontWeight: 700 }
                }}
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
                  exchangeRate !== null
                    ? `1 ${accountCurrency} = ${formatRate(exchangeRate)} ${transactionCurrency}`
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
                helperText={`Amount in ${transactionCurrency} (transaction currency)`}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position='start'>
                      <Typography sx={{ fontWeight: 700, color: 'text.secondary' }}>{transactionCurrency}</Typography>
                    </InputAdornment>
                  )
                }}
              />
            </Grid>
          </Grid>
        </StyledFormCard>
      </Grid>

      {/* Transfer Details */}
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
                {transferFromAccounts.length === 0 ? (
                  <MenuItem disabled value=''>
                    {isAccountsLoading ? 'Loading accounts...' : 'No accounts found'}
                  </MenuItem>
                ) : (
                  transferFromAccounts.map(account => (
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
                  {selectedTransferFromAccount
                    ? `${selectedTransferFromAccount.currency ?? 'USD'} ${selectedTransferFromAccount.balance}`
                    : '—'}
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
          <LoadingButton
            variant='outlined'
            sx={{ borderColor: 'divider', color: 'text.primary' }}
            onClick={handleCancel}
          >
            Cancel
          </LoadingButton>

          <LoadingButton
            variant='contained'
            loadingPosition='end'
            loading={submitting}
            disabled={!isFormValid()}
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
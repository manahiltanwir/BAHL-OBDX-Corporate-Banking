import React, { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { styled, useTheme, alpha } from '@mui/material/styles'
import { Alert, Box, Button, Card, Divider, Grid, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import AccountBalanceIcon from '@mui/icons-material/AccountBalance'
import NotesIcon from '@mui/icons-material/Notes'
import AttachFileIcon from '@mui/icons-material/AttachFile'
import LoadingButton from '@mui/lab/LoadingButton'
import { formatRate } from 'src/@core/utils/exchangeRates'
import { getFileExtension } from 'src/@core/utils/paymentAttachments'
import useOfttSinglePayment from 'src/@core/hooks/apps/useOfttSinglePayment'
import { getCurrencyNumericCode } from 'src/@core/utils/currencyCodes'
// Single payment page se query me aane wala data
interface SinglePaymentForm {
  transferFrom: string // account number
  transferFromTitle?: string
  transferFromLabel?: string
  currency: string
  amount: string
  accountCurrency?: string
  exchangeRate?: number | null
  equivalentAmount?: number | null
  paymentMode?: string
  remarks?: string
  attachments?: string[] // upload ho chuki files ke naam
}

const formatNumber = (value: number | string | null | undefined, digits = 2) => {
  const number = Number(value)

  if (value === null || value === undefined || value === '' || !Number.isFinite(number)) return '—'

  return number.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

const StyledSummaryCard = styled(Card)(({ theme }) => ({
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

const SummaryRow = ({ label, value }: { label: string; value: string }) => (
  <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 1.25, gap: 2 }}>
    <Typography variant='body2' color='text.secondary' sx={{ flexShrink: 0 }}>
      {label}
    </Typography>
    <Typography variant='body2' sx={{ fontWeight: 600, textAlign: 'right', wordBreak: 'break-word' }}>
      {value || '—'}
    </Typography>
  </Box>
)

const Page = () => {
  const router = useRouter()
  const theme = useTheme()
  const submittingRef = useRef(false)

  const [form, setForm] = useState<SinglePaymentForm | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // Payment ID single payment page par page khulte hi bani thi, store se aati hai
  const { paymentId, createPayment, resetPayment } = useOfttSinglePayment()

  useEffect(() => {
    if (!router.isReady) return

    const { data } = router.query

    if (typeof data === 'string') {
      try {
        const parsed = JSON.parse(decodeURIComponent(data)) as SinglePaymentForm
        setForm(parsed)
      } catch {
        setError('Could not load transfer details. Please start again.')
      }
    } else {
      setError('No transfer details found. Please start again.')
    }
  }, [router.isReady, router.query])

  const handleBack = () => {
    if (form) {
      // Send user back to the form pre-filled with existing values
      router.push({
        pathname: '/Corporate-InnerPages/International-Payments/single-payment',
        query: { data: encodeURIComponent(JSON.stringify(form)) }
      })
    } else {
      router.push('/Corporate-InnerPages/International-Payments/single-payment')
    }
  }

  // Query kharab/purani ho (maslan URL haath se badli gayi) to confirm nahi hone dena
  const isConfirmable =
    Boolean(form?.transferFrom) &&
    Number(form?.amount) > 0 &&
    form?.exchangeRate !== null &&
    form?.exchangeRate !== undefined &&
    form?.equivalentAmount !== null &&
    form?.equivalentAmount !== undefined &&
    Boolean(paymentId)
    && Boolean(getCurrencyNumericCode(form?.accountCurrency || ''))

  const handleConfirm = async () => {
    if (!form || !isConfirmable || submittingRef.current) return

    submittingRef.current = true
    setSubmitting(true)

    try {
      const accountCurrency = (form.accountCurrency || '').toUpperCase()
      const txnCurrency = (form.currency || '').toUpperCase()

      const result = await createPayment({
        paymentId,
        fromAccountNumber: form.transferFrom,
        fromAccountTitle: form.transferFromTitle || '',
        fromAccountCurrency: accountCurrency,
        fromAccountCurrencyCode: getCurrencyNumericCode(accountCurrency),
        txnAmount: Number(form.amount),
        remarks: (form.remarks || '').trim(),
        txnCurrency,
        txnCurrencyCode: getCurrencyNumericCode(txnCurrency),
        convertedAmount: Number(form.equivalentAmount),
        exchangeRate: Number(form.exchangeRate)
      })

      await router.push({
        pathname: '/Corporate-InnerPages/International-Payments/single-payment/review-single-payment/single-payment-success',
        query: { data: encodeURIComponent(JSON.stringify({ ...form, paymentId: result.paymentId || paymentId })) }
      })

      resetPayment()
    } catch {
      // Error ka toast API ke slice/hook me dikhe ga, user isi page par rahega
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  if (error) {
    return (
      <Grid container spacing={6}>
        <Grid item xs={12}>
          <Alert severity='error' sx={{ mb: 2 }}>
            {error}
          </Alert>
          <Button startIcon={<ArrowBackIcon fontSize='small' />} onClick={handleBack}>
            Back to Single Payment
          </Button>
        </Grid>
      </Grid>
    )
  }

  if (!form) {
    return null
  }

  const transactionCurrency = (form.currency || '').toUpperCase()
  const accountCurrency = (form.accountCurrency || '').toUpperCase()
  const hasRate = form.exchangeRate !== null && form.exchangeRate !== undefined
  const remarks = (form.remarks || '').trim()

  return (
    <Grid container spacing={6}>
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
            Review & Confirm Transfer
          </Typography>
        </Box>
      </Grid>

      {!isConfirmable && (
        <Grid item xs={12}>
          <Alert severity='warning'>
            Some transfer details are missing or the session has expired. Please go back and fill them in again.
          </Alert>
        </Grid>
      )}

      {/* Amount Summary */}
      <Grid item xs={12}>
        <StyledSummaryCard
          sx={{
            background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.08)} 0%, ${alpha(theme.palette.primary.main, 0.02)} 100%)`,
            border: `1px solid ${alpha(theme.palette.primary.main, 0.25)}`,
            textAlign: 'center'
          }}
        >
          <Typography variant='caption' color='text.secondary'>
            You are sending
          </Typography>
          <Typography variant='h3' sx={{ fontWeight: 800, color: 'primary.main', my: 0.5 }}>
            {accountCurrency} {formatNumber(form.amount)}
          </Typography>
          {hasRate && (
            <Typography variant='body2' color='text.secondary'>
              Equivalent to{' '}
              <strong>
                {transactionCurrency} {formatNumber(form.equivalentAmount)}
              </strong>
            </Typography>
          )}
        </StyledSummaryCard>
      </Grid>

      {/* Transfer From */}
      <Grid item xs={12}>
        <StyledSummaryCard>
          <StyledSectionTitle>
            <AccountBalanceIcon sx={{ fontSize: 18 }} />
            Transfer From
          </StyledSectionTitle>

          <SummaryRow label='Account Number' value={form.transferFrom} />
          <Divider />
          <SummaryRow label='Account Title' value={form.transferFromTitle || ''} />
        </StyledSummaryCard>
      </Grid>

      {/* Payment Details */}
      <Grid item xs={12}>
        <StyledSummaryCard>
          <StyledSectionTitle>
            <NotesIcon sx={{ fontSize: 18 }} />
            Payment Details
          </StyledSectionTitle>

          <SummaryRow label='Transaction Currency' value={transactionCurrency} />
          <Divider />
          <SummaryRow label='Amount' value={`${accountCurrency} ${formatNumber(form.amount)}`} />
          <Divider />
          <SummaryRow
            label='Exchange Rate'
            value={hasRate ? `1 ${accountCurrency} = ${formatRate(form.exchangeRate)} ${transactionCurrency}` : ''}
          />
          <Divider />
          <SummaryRow
            label='Equivalent Amount'
            value={hasRate ? `${transactionCurrency} ${formatNumber(form.equivalentAmount)}` : ''}
          />
          <Divider />
          <SummaryRow label='Mode of Payment' value={form.paymentMode || ''} />
          {/* Remarks sirf tab dikhte hain jab user ne likhe hon */}
          {remarks && (
            <>
              <Divider />
              <SummaryRow label='Remarks' value={remarks} />
            </>
          )}
        </StyledSummaryCard>
      </Grid>

      {/* Attachments */}
      {(form.attachments?.length ?? 0) > 0 && (
        <Grid item xs={12}>
          <StyledSummaryCard>
            <StyledSectionTitle>
              <AttachFileIcon sx={{ fontSize: 18 }} />
              Attachments
            </StyledSectionTitle>

            {form.attachments?.map((name, index) => (
              <React.Fragment key={name}>
                {index > 0 && <Divider />}
                <SummaryRow label={`${index + 1}. ${getFileExtension(name).toUpperCase()}`} value={name} />
              </React.Fragment>
            ))}
          </StyledSummaryCard>
        </Grid>
      )}

      {/* Actions */}
      <Grid item xs={12}>
        <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'flex-end' }}>
          <LoadingButton
            variant='outlined'
            sx={{ borderColor: 'divider', color: 'text.primary' }}
            onClick={handleBack}
            disabled={submitting}
          >
            Edit Details
          </LoadingButton>

          <LoadingButton
            variant='contained'
            loadingPosition='end'
            loading={submitting}
            disabled={!isConfirmable}
            startIcon={<CheckCircleOutlineIcon fontSize='small' />}
            onClick={handleConfirm}
          >
            Confirm & Transfer
          </LoadingButton>
        </Box>
      </Grid>
    </Grid>
  )
}

Page.acl = {
  action: 'itsHaveAccess',
  subject: 'international-payments-review-single-payment-page'
}

export default Page

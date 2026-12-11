import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import AccountBalanceIcon from '@mui/icons-material/AccountBalance'
import PaymentSuccessReceipt from 'src/@core/components/apps/payments/PaymentSuccessReceipt'
import { formatRate } from 'src/@core/utils/exchangeRates'

interface SinglePaymentForm {
  transferFrom: string
  transferFromTitle?: string
  currency: string // transaction currency
  amount: string // account currency me
  accountCurrency?: string
  exchangeRate?: number | null
  equivalentAmount?: number | null
  paymentMode?: string
  remarks?: string
  attachments?: string[]
  // Review page se API response ke baad aata hai
  paymentId?: string
}

const formatNumber = (value: number | string | null | undefined) => {
  const number = Number(value)

  if (value === null || value === undefined || value === '' || !Number.isFinite(number)) return '-'

  return number.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const Page = () => {
  const router = useRouter()

  const [form, setForm] = useState<SinglePaymentForm | null>(null)

  useEffect(() => {
    if (!router.isReady) return

    const { data } = router.query

    if (typeof data === 'string') {
      try {
        const parsed = JSON.parse(decodeURIComponent(data)) as SinglePaymentForm
        setForm(parsed)
      } catch {
        setForm(null)
      }
    }
  }, [router.isReady, router.query])

  const handleGoHome = () => {
    router.push('/corporate-dashboard')
  }

  const handleNewTransfer = () => {
    router.push('/Corporate-InnerPages/International-Payments/single-payment')
  }

  if (!form) return null

  const accountCurrency = (form.accountCurrency || '').toUpperCase()
  const transactionCurrency = (form.currency || '').toUpperCase()
  const hasRate = form.exchangeRate !== null && form.exchangeRate !== undefined
  const remarks = (form.remarks || '').trim()
  const attachmentCount = form.attachments?.length ?? 0

  // Payment ID tab hi dikhaye jab API ne di ho
  const paymentDetailRows = [form.paymentId ? { label: 'Payment ID', value: form.paymentId } : null].filter(
    Boolean
  ) as { label: string; value: string }[]

  const transferDetailRows = [
    { label: 'Transaction Currency', value: transactionCurrency },
    { label: 'Amount', value: `${accountCurrency} ${formatNumber(form.amount)}` },
    {
      label: 'Exchange Rate',
      value: hasRate ? `1 ${accountCurrency} = ${formatRate(form.exchangeRate)} ${transactionCurrency}` : '-'
    },
    {
      label: 'Equivalent Amount',
      value: hasRate ? `${transactionCurrency} ${formatNumber(form.equivalentAmount)}` : '-'
    },
    { label: 'Mode of Payment', value: form.paymentMode || '-' },
    remarks ? { label: 'Remarks', value: remarks } : null,
    attachmentCount > 0 ? { label: 'Attachments', value: String(attachmentCount) } : null
  ].filter(Boolean) as { label: string; value: string }[]

  return (
    <PaymentSuccessReceipt
      headline='Transfer Successful'
      description='Your international payment has been submitted and is now being processed.'
      amountText={`${accountCurrency} ${formatNumber(form.amount)}`}
      amountSubtext={
        hasRate ? (
          <>
            equivalent to{' '}
            <strong>
              {transactionCurrency} {formatNumber(form.equivalentAmount)}
            </strong>
          </>
        ) : undefined
      }
      onGoHome={handleGoHome}
      newActionLabel='New Transfer'
      onNewAction={handleNewTransfer}
      sections={[
        ...(paymentDetailRows.length > 0 ? [{ title: 'Payment Details', rows: paymentDetailRows }] : []),
        {
          title: 'Transfer From',
          rows: [
            {
              icon: <AccountBalanceIcon sx={{ fontSize: 16, color: 'text.secondary' }} />,
              label: 'Account',
              value: form.transferFrom
            },
            { label: 'Account Title', value: form.transferFromTitle || '-' }
          ]
        },
        { title: 'Transfer Details', rows: transferDetailRows }
      ]}
    />
  )
}

Page.acl = {
  action: 'itsHaveAccess',
  subject: 'international-payments-single-payment-success-page'
}

export default Page

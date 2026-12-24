import { useEffect, useMemo, useState } from 'react'
import { useTheme } from '@mui/material/styles'
import {
    Box,
    Button,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Divider,
    Grid,
    IconButton,
    Tabs,
    Typography
} from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong'
import AccountBalanceIcon from '@mui/icons-material/AccountBalance'
import PersonOutlineIcon from '@mui/icons-material/PersonOutline'
import ResultsTable from 'src/@core/components/Resultstable'
import PaymentSuccessReceipt from 'src/@core/components/apps/payments/PaymentSuccessReceipt'
import useInqOftt from 'src/@core/hooks/apps/useInqOftt'
import { InqOfttPayment } from 'src/types/apps/inqOftt'

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

type PaymentType = 'single' | 'bulk'

const typeLabels: Record<PaymentType, string> = {
    single: 'Single',
    bulk: 'Bulk'
}

const columns = [
    { key: 'fromAccountNumber', label: 'From Account No' },
    { key: 'fromAccountTitle', label: 'From Account Title' },
    { key: 'referenceNumber', label: 'Reference Number' },
    { key: 'requestYear', label: 'Request Year' },
    { key: 'txnAmount', label: 'Txn Amount' },
    { key: 'txnCurrency', label: 'Txn Currency' }
]

const gridTemplateColumns = '1.6fr 1.8fr 1.3fr 1fr 1.2fr 0.8fr'

const formatNumber = (value: number | string | null | undefined) => {
    const number = Number(value)

    if (value === null || value === undefined || value === '' || !Number.isFinite(number)) return '—'

    return number.toLocaleString('en-US', { minimumFractionDigits: 2 })
}

// ** Small helper for the view modal's label/value rows
const ReviewItem = ({ label, value }: { label: string; value?: string | null }) => (
    <Grid item xs={12} sm={6}>
        <Typography variant='caption' sx={{ color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            {label}
        </Typography>
        <Typography variant='body2' sx={{ fontWeight: 500, mt: 0.5 }}>
            {value || '—'}
        </Typography>
    </Grid>
)

// -----------------------------------------------------------------------------
// Page
// -----------------------------------------------------------------------------

type FilterTab = 'all' | PaymentType

const Page = () => {
    const theme = useTheme()

    const { list, detail, isListLoading, isDetailLoading, fetchList, fetchDetail, clearDetail } = useInqOftt()

    const [filter, setFilter] = useState<FilterTab>('all')

    const [selectedPayment, setSelectedPayment] = useState<InqOfttPayment | null>(null)
    const [viewOpen, setViewOpen] = useState(false)

    const [receiptOpen, setReceiptOpen] = useState(false)

    useEffect(() => {
        fetchList()
    }, [])

    // Ye API sirf single payments deti hai
    const filteredPayments = useMemo(() => (filter === 'bulk' ? [] : list), [filter, list])

    const handleRowClick = (payment: InqOfttPayment) => {
        setSelectedPayment(payment)
        setViewOpen(true)
        clearDetail()

        // Reference number ke baghair inquiry nahi ho sakti
        if (!payment.referenceNumber) return

        fetchDetail({
            accountNumber: payment.fromAccountNumber,
            // requestYear null ho to createdAt ka saal
            requestYear: Number(payment.requestYear ?? payment.createdAt.slice(0, 4)),
            requestNumber: payment.referenceNumber
        })
    }

    const handleCloseView = () => {
        setViewOpen(false)
        setSelectedPayment(null)
        clearDetail()
    }

    const handleShowReceipt = () => {
        setViewOpen(false)
        setReceiptOpen(true)
    }

    const handleCloseReceipt = () => {
        setReceiptOpen(false)
        setSelectedPayment(null)
        clearDetail()
    }

    const amountText = detail ? `${detail.currencyName ?? ''} ${formatNumber(detail.frxRequestInstrumentAmount)}` : ''

    return (
        <Box>
            <Typography variant='h5' sx={{ fontWeight: 700, mb: 1 }}>
                Payment Inquiry
            </Typography>
            <Typography variant='body2' color='text.secondary' sx={{ mb: 3 }}>
                Track the status of your single and bulk payments in one place.
            </Typography>

            <Tabs
                value={filter}
                onChange={(_event, value: FilterTab) => setFilter(value)}
                sx={{ mb: 1, minHeight: 36, '& .MuiTab-root': { minHeight: 36, textTransform: 'none', fontWeight: 600 } }}
            >
                {/* <Tab value='all' label='All Payments' /> */}
                {/* <Tab value='single' label='Single Payment' /> */}
                {/* <Tab value='bulk' label='Bulk Payment' /> */}
            </Tabs>

            <ResultsTable<InqOfttPayment>
                columns={columns}
                rows={filteredPayments}
                getRowKey={payment => payment.paymentId}
                gridTemplateColumns={gridTemplateColumns}
                headerColor={theme.palette.primary.main}
                emptyMessage={isListLoading ? 'Loading payments...' : 'No Payments Found'}
                onRowClick={handleRowClick}
                renderRow={payment => (
                    <>
                        <Typography variant='body2' sx={{ fontWeight: 600 }}>
                            {payment.fromAccountNumber}
                        </Typography>
                        <Typography variant='body2'>{payment.fromAccountTitle}</Typography>
                        <Typography variant='body2'>{payment.referenceNumber || '—'}</Typography>
                        <Typography variant='body2'>{payment.requestYear || '—'}</Typography>
                        <Typography variant='body2' sx={{ fontWeight: 600 }}>
                            {formatNumber(payment.txnAmount)}
                        </Typography>
                        <Typography variant='body2'>{payment.txnCurrency}</Typography>
                    </>
                )}
            />

            {/* Payment Details Modal */}
            <Dialog open={viewOpen} onClose={handleCloseView} maxWidth='sm' fullWidth>
                <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    Payment Details
                    <IconButton size='small' onClick={handleCloseView}>
                        <CloseIcon fontSize='small' />
                    </IconButton>
                </DialogTitle>

                <Divider />

                <DialogContent sx={{ pt: 4 }}>
                    {isDetailLoading ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                            <CircularProgress />
                        </Box>
                    ) : detail ? (
                        <Grid container spacing={4}>
                            <ReviewItem label='Branch Status' value={detail.status} />
                            <ReviewItem label='Branch Name' value={detail.branchName} />
                            <ReviewItem label='Request Number' value={detail.requestNumber} />
                            <ReviewItem label='Request Date' value={detail.requestDate} />
                            <ReviewItem label='Account Title' value={detail.accountTitle} />
                            <ReviewItem label='Currency' value={detail.currencyName} />
                            <ReviewItem label='Instrument Amount' value={formatNumber(detail.frxRequestInstrumentAmount)} />
                            <ReviewItem label='Exchange Rate' value={detail.frxRequestExchangeRate} />
                            <ReviewItem label='Document Number' value={detail.documentNumber} />
                            <ReviewItem label='Document Year' value={detail.documentYear} />
                            <ReviewItem label='CPU Status' value={detail.cpuStatus} />
                            <ReviewItem label='Reject Reason' value={detail.rejectReason} />
                        </Grid>
                    ) : (
                        <Typography variant='body2' color='text.secondary'>
                            {selectedPayment && !selectedPayment.referenceNumber
                                ? 'Reference number is not available for this payment.'
                                : 'Payment details are not available.'}
                        </Typography>
                    )}
                </DialogContent>

                <Divider />

                <DialogActions sx={{ p: 3 }}>
                    <Button variant='outlined' color='secondary' onClick={handleCloseView}>
                        Close
                    </Button>

                    {/* Details aane par receipt button */}
                    {detail && (
                        <Button
                            variant='contained'
                            startIcon={<ReceiptLongIcon fontSize='small' />}
                            onClick={handleShowReceipt}
                        >
                            Show Payment Receipt
                        </Button>
                    )}
                </DialogActions>
            </Dialog>

            {/* Payment Receipt Modal */}
            <Dialog open={receiptOpen} onClose={handleCloseReceipt} maxWidth='md' fullWidth>
                <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    Payment Receipt
                    <IconButton size='small' onClick={handleCloseReceipt}>
                        <CloseIcon fontSize='small' />
                    </IconButton>
                </DialogTitle>

                <Divider />

                <DialogContent sx={{ pt: 4, bgcolor: 'action.hover' }}>
                    {selectedPayment && detail && (
                        <PaymentSuccessReceipt
                            headline='Payment Details'
                            description='Details of your payment request.'
                            amountText={amountText}
                            referenceId={selectedPayment.referenceNumber ?? undefined}
                            homeLabel='Close'
                            onGoHome={handleCloseReceipt}
                            newActionLabel='Back to Inquiry'
                            onNewAction={handleCloseReceipt}
                            metaRows={[
                                { label: 'Reference ID', value: selectedPayment.referenceNumber ?? '' },
                                { label: 'Payment Type', value: typeLabels.single },
                                { label: 'Request Date', value: detail.requestDate ?? '' },
                                { label: 'Branch Status', value: detail.status ?? '' }
                            ]}
                            sections={[
                                {
                                    title: 'Transfer From',
                                    rows: [
                                        {
                                            icon: <AccountBalanceIcon sx={{ fontSize: 16, color: 'text.secondary' }} />,
                                            label: 'Branch Name',
                                            value: detail.branchName ?? ''
                                        },
                                        { label: 'Account Number', value: selectedPayment.fromAccountNumber },
                                        {
                                            icon: <PersonOutlineIcon sx={{ fontSize: 16, color: 'text.secondary' }} />,
                                            label: 'Account Title',
                                            value: detail.accountTitle ?? ''
                                        }
                                    ]
                                },
                                {
                                    title: 'Request Details',
                                    rows: [
                                        { label: 'Request Number', value: detail.requestNumber ?? '' },
                                        { label: 'Exchange Rate', value: detail.frxRequestExchangeRate ?? '' },
                                        { label: 'Document Number', value: detail.documentNumber ?? '' },
                                        { label: 'Document Year', value: detail.documentYear ?? '' },
                                        { label: 'CPU Status', value: detail.cpuStatus ?? '' },
                                        { label: 'Reject Reason', value: detail.rejectReason ?? '' }
                                    ]
                                }
                            ]}
                        />
                    )}
                </DialogContent>
            </Dialog>
        </Box>
    )
}

Page.acl = { action: 'itsHaveAccess', subject: 'international-payments-payments-inquiry-page' }

export default Page
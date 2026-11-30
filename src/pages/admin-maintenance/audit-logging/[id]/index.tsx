'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/router'
import { styled } from '@mui/material/styles'
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Chip,
  Divider,
  Grid,
  IconButton,
  Tooltip,
  Typography
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import CheckIcon from '@mui/icons-material/Check'
import PersonOutlineIcon from '@mui/icons-material/PersonOutline'
import HistoryIcon from '@mui/icons-material/History'
import DataObjectIcon from '@mui/icons-material/DataObject'
import { useAuditLogging } from 'src/@core/hooks/apps/useAuditLogging'
import { AuditLoggingApi } from 'src/types/apps/auditLogging'

const StyledCard = styled(Card)(({ theme }) => ({
  borderRadius: theme.shape.borderRadius * 1.75,
  boxShadow: theme.shadows[2],
  marginBottom: theme.spacing(3)
}))

const JsonViewerBox = styled(Box)(({ theme }) => ({
  backgroundColor: theme.palette.mode === 'dark' ? '#1e1e2d' : '#f8f9fa',
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  padding: theme.spacing(2),
  maxHeight: 350,
  overflow: 'auto',
  fontFamily: 'monospace',
  fontSize: '0.825rem',
  whiteSpace: 'pre-wrap',
  wordBreak: 'break-word',
  position: 'relative'
}))

const formatJsonPayload = (data: string | object | null | undefined) => {
  if (!data) return 'No data available'
  try {
    const parsed = typeof data === 'string' ? JSON.parse(data) : data
    return JSON.stringify(parsed, null, 2)
  } catch (error) {
    return String(data)
  }
}

const getMethodColor = (method?: string) => {
  switch (method?.toUpperCase()) {
    case 'GET':
      return 'info'
    case 'POST':
      return 'success'
    case 'PUT':
    case 'PATCH':
      return 'warning'
    case 'DELETE':
      return 'error'
    default:
      return 'default'
  }
}

const DetailItem = ({
  label,
  value,
  isMonospace = false
}: {
  label: string
  value: React.ReactNode
  isMonospace?: boolean
}) => (
  <Box sx={{ mb: 2 }}>
    <Typography variant='caption' color='text.secondary' sx={{ display: 'block', fontWeight: 500, mb: 0.5 }}>
      {label}
    </Typography>
    <Typography
      variant='body2'
      sx={{
        fontWeight: 600,
        color: value ? 'text.primary' : 'text.disabled',
        fontFamily: isMonospace ? 'monospace' : 'inherit',
        wordBreak: 'break-all'
      }}
    >
      {value || 'N/A'}
    </Typography>
  </Box>
)

const PayloadBlock = ({ title, data }: { title: string; data: any }) => {
  const [copied, setCopied] = useState(false)
  const formattedData = formatJsonPayload(data)
  const hasData = data !== null && data !== undefined && data !== ''

  const handleCopy = () => {
    if (!hasData) return
    navigator.clipboard.writeText(formattedData)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Box sx={{ mb: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <Typography variant='subtitle2' sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
        {hasData ? (
          <Tooltip title={copied ? 'Copied!' : 'Copy JSON'}>
            <IconButton size='small' onClick={handleCopy} color={copied ? 'success' : 'default'}>
              {copied ? <CheckIcon fontSize='small' /> : <ContentCopyIcon fontSize='small' />}
            </IconButton>
          </Tooltip>
        ) : null}
      </Box>
      <JsonViewerBox>
        <Typography
          component='pre'
          sx={{
            m: 0,
            fontFamily: 'inherit',
            fontSize: 'inherit',
            color: hasData ? 'text.primary' : 'text.disabled'
          }}
        >
          {formattedData}
        </Typography>
      </JsonViewerBox>
    </Box>
  )
}

const Page = ({ logData: propLogData }: { logData?: AuditLoggingApi }) => {
  const router = useRouter()
  const { store } = useAuditLogging(null)

  const matchedEntity = React.useMemo(() => {
    if (propLogData) return propLogData
    if (!router.isReady || !router.query.id || !store.entities?.length) return null

    return store.entities.find((ele: AuditLoggingApi) => String(ele.id) === String(router.query.id)) || null
  }, [propLogData, router.isReady, router.query.id, store.entities])

  React.useEffect(() => {
    if (!propLogData && router.isReady && !store.entities?.length) {
      router.replace('/admin-maintenance/audit-logging')
    }
  }, [propLogData, router.isReady, store.entities, router])

  if (!matchedEntity) {
    return null
  }

  const logData = matchedEntity

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return 'N/A'
    return new Date(dateStr).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  }

  return (
    <Box>
      {/* Top Action Bar */}
      <Box
        sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Button variant='outlined' startIcon={<ArrowBackIcon />} onClick={() => router.back()} size='small'>
            Back
          </Button>
          <Box>
            <Typography variant='h5' sx={{ fontWeight: 700 }}>
              Audit Log Details #{logData.id}
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              Activity: <strong>{logData.activity}</strong> • {formatDate(logData.creationDate)}
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
          <Chip
            label={logData.httpMethod}
            color={getMethodColor(logData.httpMethod) as any}
            variant='outlined'
            sx={{ fontWeight: 700 }}
          />
          <Chip
            label={logData.status}
            color={logData.status?.toUpperCase() === 'SUCCESS' ? 'success' : 'error'}
            sx={{ fontWeight: 700 }}
          />
        </Box>
      </Box>

      <Grid container spacing={3}>
        {/* Left Column: User & Audit Metadata */}
        <Grid item xs={12} md={6}>
          <StyledCard sx={{ height: '100%' }}>
            <CardHeader
              avatar={<PersonOutlineIcon color='primary' />}
              title='User & Session Information'
              titleTypographyProps={{ variant: 'h6', fontWeight: 600 }}
            />
            <Divider />
            <CardContent>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <DetailItem label='User ID' value={logData.userId} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <DetailItem label='Username' value={logData.userName} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <DetailItem label='Party ID' value={logData.partyId} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <DetailItem label='User IP Address' value={logData.userIpAddress} isMonospace />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <DetailItem label='Location' value={logData.location} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <DetailItem label='Session ID' value={logData.sessionId} isMonospace />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <DetailItem label='Reference No' value={logData.referenceNo} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <DetailItem label='Activity' value={logData.activity} />
                </Grid>
              </Grid>
            </CardContent>
          </StyledCard>
        </Grid>

        {/* Right Column: Request Overview & Timestamps */}
        <Grid item xs={12} md={6}>
          <StyledCard sx={{ height: '100%' }}>
            <CardHeader
              avatar={<HistoryIcon color='primary' />}
              title='Endpoint & Audit Trail'
              titleTypographyProps={{ variant: 'h6', fontWeight: 600 }}
            />
            <Divider />
            <CardContent>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <DetailItem label='Request URL' value={logData.requestUrl} isMonospace />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <DetailItem label='Action' value={logData.action} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <DetailItem label='HTTP Method' value={logData.httpMethod} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <DetailItem label='Created By' value={logData.createdBy} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <DetailItem label='Creation Date' value={formatDate(logData.creationDate)} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <DetailItem label='Last Updated By' value={logData.lastUpdatedBy} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <DetailItem label='Last Updated Date' value={formatDate(logData.lastUpdatedDate)} />
                </Grid>
              </Grid>
            </CardContent>
          </StyledCard>
        </Grid>

        {/* Full Width Bottom Card: Payloads & Headers */}
        <Grid item xs={12}>
          <StyledCard>
            <CardHeader
              avatar={<DataObjectIcon color='primary' />}
              title='Request & Response Payloads'
              titleTypographyProps={{ variant: 'h6', fontWeight: 600 }}
            />
            <Divider />
            <CardContent>
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <PayloadBlock title='Query Parameters' data={logData.queryParameters} />
                </Grid>
                <Grid item xs={12} md={6}>
                  <PayloadBlock title='Request Headers' data={logData.requestHeaders} />
                </Grid>
                <Grid item xs={12} md={6}>
                  <PayloadBlock title='Request Payload' data={logData.requestPayload} />
                </Grid>
                <Grid item xs={12} md={6}>
                  <PayloadBlock title='Response Headers' data={logData.responseHeaders} />
                </Grid>
                <Grid item xs={12}>
                  <PayloadBlock title='Response Payload' data={logData.responsePayload} />
                </Grid>
              </Grid>
            </CardContent>
          </StyledCard>
        </Grid>
      </Grid>
    </Box>
  )
}

Page.acl = {
  action: 'itsHaveAccess',
  subject: 'admin-maintenance-audit-logging-audit-page'
}

export default Page

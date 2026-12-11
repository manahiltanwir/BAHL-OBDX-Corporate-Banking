import React, { useMemo, useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'
import Tooltip from '@mui/material/Tooltip'
import IconButton from '@mui/material/IconButton'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'
import CheckRoundedIcon from '@mui/icons-material/CheckRounded'
import RemoveCircleOutlineRoundedIcon from '@mui/icons-material/RemoveCircleOutlineRounded'
import { useDeviceBinding } from 'src/@core/hooks/apps/useDeviceBinding'
import { formatDateTime } from 'src/@core/utils/format'
import { IDeviceBinding } from 'src/types/apps/deviceBinding'

const getTodayYYYYMMDD = (): string => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const Page = () => {
  const todayStr = getTodayYYYYMMDD()

  // Search Filters (YYYY-MM-DD)
  const [username, setUsername] = useState<string>('')
  const [partyId, setPartyId] = useState<string>('')
  const [fromDate, setFromDate] = useState<string>('')
  const [toDate, setToDate] = useState<string>('')

  // Data States
//   const [devices, setDevices] = useState<IAdminDeviceBinding[]>([])
  const [hasSearched, setHasSearched] = useState<boolean>(false)
  const [formError, setFormError] = useState<string>('')
  const [searching, setSearching] = useState<boolean>(false)
  const [deregisteringId, setDeregisteringId] = useState<string | number | null>(null)
  const [copiedId, setCopiedId] = useState<string | number | null>(null)
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const { getAllUsersDevices, updateAllUsersDeviceBinding, store } = useDeviceBinding(null)

//   const activeCount = useMemo(() => devices.filter(d => d.status?.toLowerCase() === 'active').length, [devices])

  const validateFilters = (): boolean => {
    setFormError('')

    if (fromDate && fromDate > todayStr) {
      setFormError('From Date cannot be a future date.')

      return false
    }

    if (fromDate && toDate && fromDate === toDate) {
      setFormError('From Date and To Date cannot be the same.')

      return false
    }

    if (fromDate && toDate && toDate < fromDate) {
      setFormError('To Date cannot be earlier than From Date.')

      return false
    }

    return true
  }

 const handleSearch = async (e?: React.FormEvent) => {
   if (e) e.preventDefault()
   setFeedbackMsg(null)

   if (!validateFilters()) return

   const payload = {
     username: username.trim() || undefined,
     PartyId: partyId.trim() || undefined,
     fromDate: fromDate || undefined,
     toDate: toDate || undefined
   }

   const hasAtLeastOneField = Object.values(payload).some(val => val !== undefined)

   if (!hasAtLeastOneField) {
     setFeedbackMsg({
       type: 'error',
       text: 'At least one filter field is required.'
     })
     return
   }

   try {
     setSearching(true)
     setHasSearched(true)

     await getAllUsersDevices(payload)
   } catch (error) {
     console.error('Failed to search user devices:', error)
     // setDevices([])
     setFeedbackMsg({
       type: 'error',
       text: 'An error occurred while searching for devices. Please try again.'
     })
   } finally {
     setSearching(false)
   }
 }

  const handleReset = () => {
    setUsername('')
    setPartyId('')
    setFromDate('')
    setToDate('')
    setFormError('')
    setFeedbackMsg(null)
    // setDevices([])
    setHasSearched(false)
  }

  const handleDeregisterDevice = async (device: IDeviceBinding) => {
    setFeedbackMsg(null)
    try {
      setDeregisteringId(device.id)

      await updateAllUsersDeviceBinding({ id: device.id })

      const nowFormatted = new Date().toISOString().slice(0, 19).replace('T', ' ')
    //   setDevices(prev =>
    //     prev.map(item =>
    //       item.id === device.id
    //         ? {
    //             ...item,
    //             status: 'Inactive',
    //             updationDate: nowFormatted
    //           }
    //         : item
    //     )
    //   )

      setFeedbackMsg({
        type: 'success',
        text: `Device #${device.id} (${device.userId}) has been deregistered`
      })
    } catch (error) {
      console.error('Failed to deregister device:', error)
      setFeedbackMsg({
        type: 'error',
        text: `Device #${device.id} Could not be deregistered.`
      })
    } finally {
      setDeregisteringId(null)
    }
  }

  const fieldSx = {
    '& .MuiOutlinedInput-root': {
      bgcolor: '#FFFFFF',
      borderRadius: '12px',
      fontSize: '14px',
      '& fieldset': { borderColor: '#E2E8F0' },
      '&:hover fieldset': { borderColor: '#CBD5E1' },
      '&.Mui-focused fieldset': { borderColor: '#0F172A', borderWidth: '1.5px' }
    },
    '& .MuiInputLabel-root': {
      fontSize: '13.5px',
      color: '#64748B',
      '&.Mui-focused': { color: '#0F172A' }
    }
  }

  return (
    <Box sx={{ bgcolor: '#FFFFFF', minHeight: '100%', py: { xs: 4, sm: 6 }, px: { xs: 2.5, sm: 5 } }}>
      <Box sx={{ maxWidth: 1140, mx: 'auto' }}>
        {/* Header */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent='space-between'
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          spacing={2.5}
          sx={{ pb: 4, borderBottom: '1px solid #EEF2F6' }}
        >
          <Box>
            <Typography
              sx={{
                fontSize: { xs: '24px', sm: '28px' },
                fontWeight: 700,
                color: '#0F172A',
                letterSpacing: '-0.025em'
              }}
            >
              Device Management
            </Typography>
            <Typography sx={{ fontSize: '14.5px', color: '#64748B', mt: 1 }}>
              Search corporate user devices and deregister active device bindings
            </Typography>
          </Box>

          <Stack direction='row' spacing={3}>
            <Box>
              <Typography sx={{ fontSize: '11.5px', fontWeight: 600, color: '#94A3B8', letterSpacing: '0.05em' }}>
                TOTAL DEVICES
              </Typography>
              <Typography sx={{ fontSize: '20px', fontWeight: 700, color: '#0F172A', mt: 0.25 }}>
                {store.adminEntites.length}
              </Typography>
            </Box>

            <Box>
              <Typography sx={{ fontSize: '11.5px', fontWeight: 600, color: '#94A3B8', letterSpacing: '0.05em' }}>
                ACTIVE
              </Typography>
              <Typography sx={{ fontSize: '20px', fontWeight: 700, color: '#059669', mt: 0.25 }}>
                {store.adminEntites.length}
              </Typography>
            </Box>
          </Stack>
        </Stack>

        {/* Search Filter Section */}
        <Box
          component='form'
          onSubmit={handleSearch}
          sx={{
            mt: 4,
            p: { xs: 2.5, sm: 3.5 },
            borderRadius: '18px',
            bgcolor: '#F8FAFC',
            border: '1px solid #EEF2F6'
          }}
        >
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
              gap: 3
            }}
          >
            <TextField
              label='Username'
              size='medium'
              placeholder='kamranadmin'
              value={username}
              onChange={e => setUsername(e.target.value)}
              sx={fieldSx}
            />

            <TextField
              label='Party ID'
              size='medium'
              placeholder='NTN-9991'
              value={partyId}
              onChange={e => setPartyId(e.target.value)}
              sx={fieldSx}
            />

            <TextField
              label='From Date'
              type='date'
              size='medium'
              value={fromDate}
              onChange={e => {
                setFromDate(e.target.value)
                if (formError) setFormError('')
              }}
              InputLabelProps={{ shrink: true }}
              inputProps={{ max: todayStr }}
              sx={fieldSx}
            />

            <TextField
              label='To Date'
              type='date'
              size='medium'
              value={toDate}
              onChange={e => {
                setToDate(e.target.value)
                if (formError) setFormError('')
              }}
              InputLabelProps={{ shrink: true }}
              inputProps={{ max: todayStr }}
              sx={fieldSx}
            />
          </Box>

          {formError && (
            <Alert severity='error' sx={{ mt: 2.5, borderRadius: '12px' }}>
              {formError}
            </Alert>
          )}

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent='space-between'
            alignItems={{ xs: 'stretch', sm: 'center' }}
            spacing={2}
            sx={{ mt: 3.5, pt: 2.5, borderTop: '1px solid #E2E8F0' }}
          >
            <Typography sx={{ fontSize: '12.5px', color: '#64748B' }}>
              Date format: <strong>YYYY-MM-DD</strong> · From Date max: <strong>{todayStr}</strong> · Same date not
              allowed
            </Typography>

            <Stack direction='row' spacing={1.5} justifyContent='flex-end'>
              <Button
                type='button'
                onClick={handleReset}
                disabled={searching}
                startIcon={<RefreshRoundedIcon sx={{ fontSize: 18 }} />}
                sx={{
                  textTransform: 'none',
                  borderRadius: '11px',
                  fontWeight: 600,
                  fontSize: '13.5px',
                  color: '#475569',
                  px: 2.25,
                  py: 1,
                  '&:hover': { bgcolor: '#EEF2F6' }
                }}
              >
                Reset
              </Button>

              <Button
                type='submit'
                variant='contained'
                disabled={searching}
                startIcon={<SearchRoundedIcon sx={{ fontSize: 18 }} />}
                sx={{
                  textTransform: 'none',
                  borderRadius: '11px',
                  fontWeight: 600,
                  fontSize: '13.5px',
                  bgcolor: '#0F172A',
                  boxShadow: 'none',
                  px: 3,
                  py: 1,
                  '&:hover': { bgcolor: '#1E293B', boxShadow: 'none' }
                }}
              >
                {searching ? 'Searching...' : 'Search Devices'}
              </Button>
            </Stack>
          </Stack>
        </Box>

        {feedbackMsg && (
          <Alert severity={feedbackMsg.type} onClose={() => setFeedbackMsg(null)} sx={{ mt: 3, borderRadius: '12px' }}>
            {feedbackMsg.text}
          </Alert>
        )}

        {/* Device List */}
        <Box sx={{ mt: 4 }}>
          {searching ? (
            <Box sx={{ py: 10, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress size={32} sx={{ color: '#0F172A' }} />
            </Box>
          ) : !hasSearched ? (
            <Box
              sx={{
                py: 9,
                px: 3,
                textAlign: 'center',
                borderRadius: '18px',
                border: '1px solid #EEF2F6'
              }}
            >
              <Typography sx={{ fontSize: '16px', fontWeight: 600, color: '#0F172A' }}>
                Enter search filters and load devices.
              </Typography>
              <Typography sx={{ fontSize: '13.5px', color: '#64748B', mt: 1 }}>
                Specify Username, Party ID, or From Date / To Date and click Search Devices.
              </Typography>
            </Box>
          ) : store.adminEntites?.length === 0 ? (
            <Box
              sx={{
                py: 9,
                px: 3,
                textAlign: 'center',
                borderRadius: '18px',
                border: '1px solid #EEF2F6'
              }}
            >
              <Typography sx={{ fontSize: '16px', fontWeight: 600, color: '#0F172A' }}>No devices found</Typography>
              <Typography sx={{ fontSize: '13.5px', color: '#64748B', mt: 1 }}>
                Try adjusting username, party ID, or date filters
              </Typography>
            </Box>
          ) : (
            <Stack spacing={3}>
              {store.adminEntites?.map((device: IDeviceBinding) => {
                const isActive = device.status?.toLowerCase() === 'active'
                const isBusy = deregisteringId === device.id
                const isCopied = copiedId === device.id
                const resolvedPartyId = device.PartyId || device.PartyId

                return (
                  <Box
                    key={device.id}
                    sx={{
                      p: { xs: 2.5, sm: 3.5 },
                      borderRadius: '18px',
                      border: '1px solid #EEF2F6',
                      bgcolor: '#FFFFFF',
                      transition: 'border-color 0.2s ease',
                      '&:hover': { borderColor: '#CBD5E1' }
                    }}
                  >
                    {/* Top Row: Device Title + Status + Action */}
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent='space-between'
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                      spacing={2}
                      sx={{ pb: 2.5, borderBottom: '1px solid #F1F5F9' }}
                    >
                      <Box>
                        <Stack direction='row' alignItems='center' spacing={1.5} flexWrap='wrap'>
                          <Typography sx={{ fontSize: '17px', fontWeight: 700, color: '#0F172A' }}>
                            {device.manufacturer}
                          </Typography>
                          <Typography sx={{ fontSize: '13.5px', color: '#64748B' }}>
                            {device.deviceType} · OS {device.osVersion} · ID #{device.id}
                          </Typography>

                          <Stack direction='row' alignItems='center' spacing={0.75}>
                            <Box
                              sx={{
                                width: 7,
                                height: 7,
                                borderRadius: '50%',
                                bgcolor: isActive ? '#10B981' : '#EF4444'
                              }}
                            />
                            <Typography
                              sx={{
                                fontSize: '12.5px',
                                fontWeight: 600,
                                color: isActive ? '#059669' : '#DC2626'
                              }}
                            >
                              {device.status}
                            </Typography>
                          </Stack>
                        </Stack>
                      </Box>

                      {isActive && (
                        <Button
                          variant='outlined'
                          color='error'
                          disabled={isBusy}
                          startIcon={<RemoveCircleOutlineRoundedIcon sx={{ fontSize: 18 }} />}
                          onClick={() => handleDeregisterDevice(device)}
                          sx={{
                            textTransform: 'none',
                            borderRadius: '11px',
                            fontWeight: 600,
                            fontSize: '13px',
                            px: 2.25,
                            py: 0.9
                          }}
                        >
                          {isBusy ? 'Deregistering...' : 'Deregister Device'}
                        </Button>
                      )}
                    </Stack>

                    {/* Spacious Info Grid */}
                    <Box
                      sx={{
                        mt: 2.5,
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
                        gap: 2.5
                      }}
                    >
                      <Box sx={{ p: 2, borderRadius: '12px', bgcolor: '#F8FAFC' }}>
                        <Typography sx={{ fontSize: '11.5px', color: '#64748B', fontWeight: 600 }}>USER ID</Typography>
                        <Typography sx={{ fontSize: '14.5px', fontWeight: 700, color: '#0F172A', mt: 0.5 }}>
                          {device.userId}
                        </Typography>
                      </Box>

                      <Box sx={{ p: 2, borderRadius: '12px', bgcolor: '#F8FAFC' }}>
                        <Typography sx={{ fontSize: '11.5px', color: '#64748B', fontWeight: 600 }}>PARTY ID</Typography>
                        <Typography sx={{ fontSize: '14.5px', fontWeight: 700, color: '#0F172A', mt: 0.5 }}>
                          {resolvedPartyId}
                        </Typography>
                      </Box>

                      <Box sx={{ p: 2, borderRadius: '12px', bgcolor: '#F8FAFC' }}>
                        <Typography sx={{ fontSize: '11.5px', color: '#64748B', fontWeight: 600 }}>
                          CREATED BY
                        </Typography>
                        <Typography sx={{ fontSize: '14px', fontWeight: 600, color: '#0F172A', mt: 0.5 }}>
                          {device.createdBy}
                        </Typography>
                        <Typography sx={{ fontSize: '12px', color: '#64748B', mt: 0.5 }}>
                          {formatDateTime ? formatDateTime(device.creationDate) : device.creationDate}
                        </Typography>
                      </Box>

                      <Box sx={{ p: 2, borderRadius: '12px', bgcolor: '#F8FAFC' }}>
                        <Typography sx={{ fontSize: '11.5px', color: '#64748B', fontWeight: 600 }}>
                          UPDATED BY
                        </Typography>
                        <Typography sx={{ fontSize: '14px', fontWeight: 600, color: '#0F172A', mt: 0.5 }}>
                          {device.updatedBy}
                        </Typography>
                        <Typography sx={{ fontSize: '12px', color: '#64748B', mt: 0.5 }}>
                          {formatDateTime ? formatDateTime(device.updationDate) : device.updationDate}
                        </Typography>
                      </Box>
                    </Box>

                    {/* Device Hash */}
                    <Box
                      sx={{
                        mt: 2.5,
                        p: 2,
                        borderRadius: '12px',
                        bgcolor: '#F8FAFC',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 2
                      }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontSize: '11.5px', color: '#64748B', fontWeight: 600 }}>
                          DEVICE ID
                        </Typography>
                        <Typography
                          sx={{
                            fontSize: '12.5px',
                            fontFamily: 'monospace',
                            color: '#334155',
                            mt: 0.5,
                            wordBreak: 'break-all'
                          }}
                        >
                          {device.deviceId}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                )
              })}
            </Stack>
          )}
        </Box>
      </Box>
    </Box>
  )
}

Page.acl = {
  action: 'itsHaveAccess',
  subject: 'admin-maintenance-device-management-page'
}

export default Page

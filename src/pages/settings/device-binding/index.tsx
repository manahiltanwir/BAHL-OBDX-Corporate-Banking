import React, { useState, useEffect, useMemo } from 'react'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import InputAdornment from '@mui/material/InputAdornment'
import CircularProgress from '@mui/material/CircularProgress'
import DevicesIcon from '@mui/icons-material/Devices'
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import RefreshIcon from '@mui/icons-material/Refresh'
import SearchIcon from '@mui/icons-material/Search'
import { useDeviceBinding } from 'src/@core/hooks/apps/useDeviceBinding'
import { IDeviceBinding } from 'src/types/apps/deviceBinding'
import { useAuth } from 'src/hooks/useAuth'
import { formatDateTime } from 'src/@core/utils/format'
import { useTheme } from '@mui/material'

const Page = () => {
  const theme = useTheme()

  const detailItemStyle = {
    bgcolor: '#F9FAFB',
    border: '1px solid #E5E7EB',
    borderRadius: '10px',
    p: 1.5
  }

  const [devices, setDevices] = useState<IDeviceBinding[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [actionLoadingId, setActionLoadingId] = useState<string | number | null>(null)
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL')
  const { getAllDeviceBinding, store, addDeviceBinding, updateDeviceBinding } = useDeviceBinding(null)

  const {
    user: {
      userId,
      userProfile: { enterpriseRole }
    }
  } = useAuth()

  const fetchDevicesList = async () => {
    if (!userId) return
    try {
      setLoading(true)
      await getAllDeviceBinding(userId)
    } catch (error) {
      console.error('Failed to fetch trusted devices:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (userId) {
      fetchDevicesList()
    }
  }, [userId])

  const handleTrustDevice = async (device: IDeviceBinding) => {
    try {
      setActionLoadingId(device.id)

      //   const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
      //   setDevices(prev =>
      //     prev.map(item => (item.id === device.id ? { ...item, status: 'Active', updatedAt: now } : item))
      //   )
      let data = {
        userId: device.userId,
        createdBy: device.createdBy,
        deviceId: device.deviceId
      }
      addDeviceBinding(data)
    } catch (error) {
      console.error('Failed to mark device as trusted:', error)
    } finally {
      setActionLoadingId(null)
    }
  }

  const handleRevokeDevice = async (device: IDeviceBinding) => {
    try {
      setActionLoadingId(device.id)
      let data = {
        userId: device?.userId,
        id: device?.id
      }
      updateDeviceBinding(data)
      const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
      setDevices(prev =>
        prev.map(item => (item.id === device.id ? { ...item, status: 'Inactive', updatedAt: now } : item))
      )
    } catch (error) {
      console.error('Failed to revoke device:', error)
    } finally {
      setActionLoadingId(null)
    }
  }

  const filteredDevices = useMemo(() => {
    const list = devices.length > 0 ? devices : store?.entities || []

    return list.filter(item => {
      const matchesStatus = statusFilter === 'ALL' || item.status?.toUpperCase() === statusFilter

      const q = searchQuery.trim().toLowerCase()
      const matchesSearch =
        !q ||
        String(item.id).toLowerCase().includes(q) ||
        String(item.deviceId).toLowerCase().includes(q) ||
        String(item.userId).toLowerCase().includes(q) ||
        String(item.createdBy).toLowerCase().includes(q) ||
        String(item.updatedBy).toLowerCase().includes(q)

      return matchesStatus && matchesSearch
    })
  }, [devices, store?.entities, searchQuery, statusFilter])

  return (
    <Box sx={{ p: { xs: 2, sm: 3, md: 4 }, maxWidth: 1000, mx: 'auto' }}>
      {/* Page Top Bar */}
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          mb: 3
        }}
      >
        <Box>
          <Typography sx={{ fontSize: '22px', fontWeight: 700, color: '#0D2147' }}>
            Trusted Devices ({filteredDevices.length})
          </Typography>
          <Typography sx={{ fontSize: '14px', color: '#6B7280' }}>
            Manage all registered devices, statuses, and audit history
          </Typography>
        </Box>

        {/* <Button
          variant='outlined'
          startIcon={<RefreshIcon />}
          disabled={loading}
          onClick={fetchDevicesList}
          sx={{
            textTransform: 'none',
            borderRadius: '10px',
            fontWeight: 600,
            borderColor: '#105f3b',
            color: '#105f3b',
            '&:hover': { borderColor: '#0c8f54', bgcolor: 'rgba(16, 95, 59, 0.04)' }
          }}
        >
          Refresh
        </Button> */}
      </Box>

      {/* Search & Filter Bar */}
      {/* <Card
        sx={{
          mb: 3,
          borderRadius: '14px',
          boxShadow: '0 2px 12px rgba(13, 33, 71, 0.05)',
          border: '1px solid #E5E7EB'
        }}
      >
        <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              fullWidth
              size='small'
              placeholder='Search by ID, Device ID, User ID, or User...'
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position='start'>
                    <SearchIcon sx={{ color: '#6B7280', fontSize: 20 }} />
                  </InputAdornment>
                )
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '10px',
                  '&.Mui-focused fieldset': { borderColor: '#009B63' }
                }
              }}
            />

            <TextField
              select
              size='small'
              label='Status'
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')}
              sx={{
                minWidth: { xs: '100%', sm: 170 },
                '& .MuiOutlinedInput-root': {
                  borderRadius: '10px',
                  '&.Mui-focused fieldset': { borderColor: '#009B63' }
                }
              }}
            >
              <MenuItem value='ALL'>All Statuses</MenuItem>
              <MenuItem value='ACTIVE'>Active</MenuItem>
              <MenuItem value='INACTIVE'>Inactive</MenuItem>
            </TextField>
          </Stack>
        </CardContent>
      </Card> */}

      {/* Devices List */}
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress sx={{ color: '#009B63' }} />
        </Box>
      ) : filteredDevices.length === 0 ? (
        <Card sx={{ borderRadius: '16px', border: '1px solid #E5E7EB', textAlign: 'center', py: 6 }}>
          <Typography sx={{ fontSize: '16px', fontWeight: 600, color: '#0D2147' }}>No trusted devices found</Typography>
          <Typography sx={{ fontSize: '14px', color: '#6B7280', mt: 0.5 }}>
            Try adjusting your search query or status filter
          </Typography>
        </Card>
      ) : (
        <Stack spacing={2.5}>
          {filteredDevices.map(device => {
            const isActive = device.status?.toLowerCase() === 'active'
            const isRowLoading = actionLoadingId === device.id

            return (
              <Card
                key={device.id}
                sx={{
                  width: '100%',
                  borderRadius: '16px',
                  boxShadow: '0 6px 24px rgba(13, 33, 71, 0.06)',
                  border: '1px solid #E5E7EB'
                }}
              >
                <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
                  {/* Card Header */}
                  <Box
                    sx={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 2,
                      mb: 2
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Box
                        sx={{
                          width: 44,
                          height: 44,
                          borderRadius: '12px',
                          bgcolor: 'rgba(0, 155, 99, 0.1)',
                          color: '#009B63',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <DevicesIcon />
                      </Box>
                      <Box>
                        <Typography sx={{ fontSize: '17px', fontWeight: 700, color: '#0D2147' }}>
                          Device: {device.manufacturer}
                        </Typography>
                        <Typography sx={{ fontSize: '13px', color: '#6B7280' }}>
                          Username:{' '}
                          <Box component='span' sx={{ fontWeight: 600, color: '#111827' }}>
                            {device.createdBy}
                          </Box>
                        </Typography>
                      </Box>
                    </Box>

                    <Chip
                      label={device.status}
                      size='small'
                      sx={{
                        fontWeight: 600,
                        fontSize: '12px',
                        px: 1.5,
                        py: 0.5,
                        bgcolor: isActive ? 'rgba(0, 155, 99, 0.12)' : 'rgba(220, 38, 38, 0.1)',
                        color: isActive ? '#009B63' : '#DC2626',
                        border: `1px solid ${isActive ? 'rgba(0, 155, 99, 0.3)' : 'rgba(220, 38, 38, 0.25)'}`
                      }}
                    />
                  </Box>

                  <Divider sx={{ mb: 2 }} />

                  {/* Core Fields */}
                  <Box
                    sx={{
                      display: 'grid',
                      // gridTemplateColumns ko dynamic kar diya: agar columns kam honge toh
                      // auto-fit unhein barabar space mein stretch kar dega, max 3 columns tak.
                      gridTemplateColumns: {
                        xs: '1fr',
                        sm: 'repeat(auto-fit, minmax(200px, 1fr))'
                      },
                      // Agar aap fixed columns chahte hain jo space chor dein toh isko uncomment kar sakte hain:
                      // gridTemplateColumns: { xs: '1fr', sm: `repeat(${enterpriseRole != 'Administrator' ? 3 : 2}, 1fr)` },
                      gap: 1.5,
                      mb: 2
                    }}
                  >
                    <Box sx={detailItemStyle}>
                      <Typography sx={{ fontSize: '12px', color: '#6B7280', mb: 0.5 }}>ID</Typography>
                      <Typography sx={{ fontSize: '15px', fontWeight: 700, color: '#0D2147' }}>#{device.id}</Typography>
                    </Box>

                    {enterpriseRole !== 'Administrator' && (
                      <Box sx={detailItemStyle}>
                        <Typography sx={{ fontSize: '12px', color: '#6B7280', mb: 0.5 }}>Party Id</Typography>
                        <Typography sx={{ fontSize: '15px', fontWeight: 700, color: '#0D2147' }}>
                          {' '}
                          {device.PartyId}{' '}
                        </Typography>
                      </Box>
                    )}

                    <Box sx={detailItemStyle}>
                      <Typography sx={{ fontSize: '12px', color: '#6B7280', mb: 0.5 }}>OS Version</Typography>
                      <Typography sx={{ fontSize: '15px', fontWeight: 700, color: '#0D2147' }}>
                        {' '}
                        {device.osVersion}{' '}
                      </Typography>
                    </Box>
                  </Box>

                  {/* Audit Trail */}
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
                      gap: 1.5,
                      mb: 2.5
                    }}
                  >
                    <Box sx={detailItemStyle}>
                      <Typography sx={{ fontSize: '12px', color: '#6B7280', mb: 0.5 }}>Created By</Typography>
                      <Typography sx={{ fontSize: '14px', fontWeight: 600, color: '#111827' }}>
                        {device.createdBy}
                      </Typography>
                      <Typography sx={{ fontSize: '12px', color: '#6B7280', mt: 0.5 }}>
                        Created At:{' '}
                        <Box component='span' sx={{ color: '#374151', fontWeight: 500 }}>
                          {formatDateTime(device?.creationDate)}
                        </Box>
                      </Typography>
                    </Box>

                    <Box sx={detailItemStyle}>
                      <Typography sx={{ fontSize: '12px', color: '#6B7280', mb: 0.5 }}>Updated By</Typography>
                      <Typography sx={{ fontSize: '14px', fontWeight: 600, color: '#111827' }}>
                        {device.updatedBy}
                      </Typography>
                      <Typography sx={{ fontSize: '12px', color: '#6B7280', mt: 0.5 }}>
                        Updated At:{' '}
                        <Box component='span' sx={{ color: '#374151', fontWeight: 500 }}>
                          {formatDateTime(device.updationDate)}
                        </Box>
                      </Typography>
                    </Box>
                  </Box>

                  {/* Actions */}
                  <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent='flex-end' spacing={1.5}>
                    {!isActive && (
                      <Button
                        variant='contained'
                        disabled={isRowLoading}
                        startIcon={<VerifiedUserOutlinedIcon />}
                        onClick={() => handleTrustDevice(device)}
                        sx={{
                          bgcolor: '#105f3b',
                          textTransform: 'none',
                          borderRadius: '10px',
                          fontWeight: 600,
                          px: 2.5,
                          '&:hover': { bgcolor: '#0c8f54' }
                        }}
                      >
                        Mark as Trusted
                      </Button>
                    )}

                    {isActive && (
                      <Button
                        variant='outlined'
                        color='error'
                        disabled={isRowLoading}
                        startIcon={<DeleteOutlineIcon />}
                        onClick={() => handleRevokeDevice(device)}
                        sx={{
                          textTransform: 'none',
                          borderRadius: '10px',
                          fontWeight: 600,
                          px: 2.5
                        }}
                      >
                        Remove Device
                      </Button>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            )
          })}
        </Stack>
      )}
    </Box>
  )
}

Page.acl = {
  action: 'itsHaveAccess',
  subject: 'settings-device-binding-page'
}

export default Page
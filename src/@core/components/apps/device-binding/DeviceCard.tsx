import { Box, Button, Card, CardContent, Stack, Typography } from '@mui/material'
import DevicesIcon from '@mui/icons-material/Devices'
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'

export const DeviceCard = (
  device: any,
  isActive: Boolean,
  detailItemStyle: any,
  isRowLoading: false,
  handleTrustDevice: any,
  handleRevokeDevice: any
) => {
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
                Device #{device.deviceId}
              </Typography>
              <Typography sx={{ fontSize: '13px', color: '#6B7280' }}>
                User ID:{' '}
                <Box component='span' sx={{ fontWeight: 600, color: '#111827' }}>
                  {device.userId}
                </Box>
              </Typography>
            </Box>
          </Box>

          <Chip
            label={device.deviceStatus}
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
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
            gap: 1.5,
            mb: 2
          }}
        >
          <Box sx={detailItemStyle}>
            <Typography sx={{ fontSize: '12px', color: '#6B7280', mb: 0.5 }}>ID</Typography>
            <Typography sx={{ fontSize: '15px', fontWeight: 700, color: '#0D2147' }}>#{device.id}</Typography>
          </Box>

          <Box sx={detailItemStyle}>
            <Typography sx={{ fontSize: '12px', color: '#6B7280', mb: 0.5 }}>Device ID</Typography>
            <Typography sx={{ fontSize: '15px', fontWeight: 700, color: '#0D2147' }}>{device.deviceId}</Typography>
          </Box>

          <Box sx={detailItemStyle}>
            <Typography sx={{ fontSize: '12px', color: '#6B7280', mb: 0.5 }}>User ID</Typography>
            <Typography sx={{ fontSize: '15px', fontWeight: 700, color: '#0D2147' }}>{device.userId}</Typography>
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
            <Typography sx={{ fontSize: '14px', fontWeight: 600, color: '#111827' }}>{device.createdBy}</Typography>
            <Typography sx={{ fontSize: '12px', color: '#6B7280', mt: 0.5 }}>
              Created At:{' '}
              <Box component='span' sx={{ color: '#374151', fontWeight: 500 }}>
                {device.createdAt}
              </Box>
            </Typography>
          </Box>

          <Box sx={detailItemStyle}>
            <Typography sx={{ fontSize: '12px', color: '#6B7280', mb: 0.5 }}>Updated By</Typography>
            <Typography sx={{ fontSize: '14px', fontWeight: 600, color: '#111827' }}>{device.updatedBy}</Typography>
            <Typography sx={{ fontSize: '12px', color: '#6B7280', mt: 0.5 }}>
              Updated At:{' '}
              <Box component='span' sx={{ color: '#374151', fontWeight: 500 }}>
                {device.updatedAt}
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
}

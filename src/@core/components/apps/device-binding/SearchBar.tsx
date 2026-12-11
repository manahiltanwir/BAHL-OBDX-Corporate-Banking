import { Box, Button, Card, CardContent, InputAdornment, Stack, TextField, Typography } from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import MenuItem from '@mui/material/MenuItem'

export const SearchBar = (searchQuery: any, setSearchQuery: any, statusFilter: any, setStatusFilter:any) => {
  return (
    <Card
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
    </Card>
  )
}

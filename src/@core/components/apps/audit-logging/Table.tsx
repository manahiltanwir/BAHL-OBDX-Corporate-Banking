// ** MUI Imports
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'

import { DataGrid } from 'src/@core/components/tables'

// ** Store Imports
import { useDispatch, useSelector } from 'react-redux'

// ** Types Imports
import { RootState, AppDispatch } from 'src/store'
import { useMemo } from 'react'

import { IAuditLogging } from 'src/types/apps/auditLogging'
import RowOptions from './RowOptions'

interface CellType {
  row: IAuditLogging
}


const Table = () => {
  // ** Hooks
  const store: any = useSelector((state: RootState) => state.auditLogging)
  
  const columns = useMemo(
    () => [
      {
        flex: 0.1,
        minWidth: 150,
        field: 'userName',
        headerName: 'Username',
        renderCell: ({ row }: CellType) => (
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Typography noWrap component='a' variant='subtitle2' sx={{ color: 'text.primary', textDecoration: 'none' }}>
              {row.userName}
            </Typography>
          </Box>
        )
      },
      {
        flex: 0.1,
        minWidth: 150,
        field: 'status',
        headerName: 'Status',
        renderCell: ({ row }: CellType) => (
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Typography noWrap component='a' variant='subtitle2' sx={{ color: 'text.primary', textDecoration: 'none' }}>
              {row?.status}
            </Typography>
          </Box>
        )
      },
      // {
      //   flex: 0.1,
      //   minWidth: 150,
      //   field: 'partyId',
      //   headerName: 'Party Id',
      //   renderCell: ({ row }: CellType) => (
      //     <Box sx={{ display: 'flex', alignItems: 'center' }}>
      //       <Typography noWrap component='a' variant='subtitle2' sx={{ color: 'text.primary', textDecoration: 'none' }}>
      //         {row?.partyId}
      //       </Typography>
      //     </Box>
      //   )
      // },
      {
        flex: 0.1,
        minWidth: 150,
        field: 'action',
        headerName: 'Action',
        renderCell: ({ row }: CellType) => (
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Typography noWrap component='a' variant='subtitle2' sx={{ color: 'text.primary', textDecoration: 'none' }}>
              {row?.action}
            </Typography>
          </Box>
        )
      },
      {
        flex: 0.1,
        minWidth: 150,
        field: 'activity',
        headerName: 'Activity',
        renderCell: ({ row }: CellType) => (
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Typography
                noWrap
                component='a'
                variant='subtitle2'
                sx={{ color: 'text.primary', textDecoration: 'none' }}
              >
                {row?.activity}
              </Typography>
          </Box>
        )
      },
      {
        flex: 0.1,
        minWidth: 90,
        sortable: false,
        field: 'actions',
        headerName: 'Actions',
        renderCell: ({ row }: CellType) => (
          <RowOptions
            id={row.id || ''}
            // row={row}
            // handleModal={handleModal}
          />
        )
      }
    ],
    []
  )

  return (
    <DataGrid
      rows={store.entities || []}
      columns={columns}
      loading={store.status === 'pending'}
    />
  )
}

export default Table

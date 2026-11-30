import React, { useEffect, useState } from 'react'
import { styled } from '@mui/material/styles'
import { Box, Card, Grid, MenuItem, Typography } from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import LoadingButton from '@mui/lab/LoadingButton'
import { useAuditLogging } from 'src/@core/hooks/apps/useAuditLogging'
import { AuditLoggingForm } from 'src/types/apps/auditLogging'
import { InputField } from 'src/@core/components/form'
import Table from 'src/@core/components/apps/audit-logging/Table'
import { clearAction } from 'src/store/apps/audit-logging'
import { useRouter } from 'next/router'

const StyledSearchCard = styled(Card)(({ theme }) => ({
  padding: theme.spacing(3.75),
  borderRadius: theme.shape.borderRadius * 1.75,
  boxShadow: theme.shadows[2],
  marginBottom: 10
}))

const now = new Date()
const maxDate = now.toLocaleDateString('en-CA')

const sixMonthsAgoDate = new Date(now)
sixMonthsAgoDate.setMonth(sixMonthsAgoDate.getMonth() - 6)
const minDate = sixMonthsAgoDate.toLocaleDateString('en-CA')

const Page = () => {
  const {
    form: { control, handleSubmit, reset, setError },
    getUsers,
    store,
    dispatch
  } = useAuditLogging(null)

  const [hasSearched, setHasSearched] = useState<Boolean>(false)

  const router = useRouter()

  const handleClear = () => {
    reset()
    setHasSearched(false)
    dispatch(clearAction({ id: '1' }))
  }

  useEffect(() => {
    return () => {
      if (!router.pathname.includes('audit-logging')) handleClear()
    }
  }, [])

  const onSubmit = (data: AuditLoggingForm | any) => {
    if (store.entities.length) {
      handleClear()
    }

    const hasAtLeastOneField = Object.values(data).some(
      value => value !== null && value !== undefined && value.toString().trim() !== ''
    )

    if (!hasAtLeastOneField) {
      setError('userId', { type: 'manual', message: 'At least one field is mandatory.' }, { shouldFocus: true })
      return
    }

    setHasSearched(true)
    getUsers({ ...data })
  }

  return (
    <Grid container spacing={6}>
      {/* Search */}
      <Grid item xs={12}>
        <StyledSearchCard>
          <form onSubmit={handleSubmit(onSubmit)}>
            <Typography variant='h6' sx={{ fontWeight: 600, mb: 3, textAlign: 'center' }}>
              Search Audit Logging
            </Typography>
            <Grid container spacing={3}>
              <Grid item xs={12} sm={4} md={3}>
                <InputField
                  name={'userId'}
                  label={'User Id'}
                  placeholder={`Enter User Id`}
                  type={'text'}
                  control={control}
                  size='small'
                  fullWidth
                />
              </Grid>
              <Grid item xs={12} sm={4} md={3}>
                <InputField
                  name={'partyId'}
                  label={'Party ID'}
                  placeholder={`Enter Party ID`}
                  type={'text'}
                  control={control}
                  size='small'
                  fullWidth
                />
              </Grid>
              <Grid item xs={12} sm={4} md={3}>
                {/* @ts-ignore */}
                <InputField
                  select
                  fullWidth
                  size='small'
                  label='Status'
                  control={control}
                  name='status'
                  defaultValue='Success'
                  placeholder='Select Status'
                >
                  {['Success', 'Failure'].map(country => (
                    <MenuItem key={country} value={country}>
                      {country}
                    </MenuItem>
                  ))}
                </InputField>
              </Grid>
              <Grid item xs={12} sm={4} md={3}>
                <InputField
                  name={'userName'}
                  label={'Username'}
                  placeholder={`Enter Username`}
                  type={'text'}
                  control={control}
                  size='small'
                  fullWidth
                />
              </Grid>
              <Grid item xs={12} sm={4} md={3}>
                <InputField
                  name={'httpMethod'}
                  label={'Http Method'}
                  placeholder={`Enter Http Method`}
                  type={'text'}
                  control={control}
                  size='small'
                  fullWidth
                />
              </Grid>
              <Grid item xs={12} sm={4} md={3}>
                <InputField
                  name={'userIpAddress'}
                  label={'User IP Address'}
                  placeholder={`Enter User IP Address`}
                  type={'text'}
                  control={control}
                  size='small'
                  fullWidth
                />
              </Grid>
              <Grid item xs={12} sm={4} md={3}>
                <InputField
                  name={'location'}
                  label={'Location'}
                  placeholder={`Enter Location`}
                  type={'text'}
                  control={control}
                  size='small'
                  fullWidth
                />
              </Grid>
              <Grid item xs={12} sm={4} md={3}>
                <InputField
                  name={'activity'}
                  label={'Activity'}
                  placeholder={`Enter Activity`}
                  type={'text'}
                  control={control}
                  size='small'
                  fullWidth
                />
              </Grid>
              <Grid item xs={12} sm={6} md={6}>
                <InputField
                  name={'creationDateFrom'}
                  label={'Date From'}
                  placeholder={`Enter Date From`}
                  type={'date'}
                  control={control}
                  size='small'
                  fullWidth
                  // @ts-ignore
                  InputLabelProps={{ shrink: true }}
                  inputProps={{ min: minDate, max: maxDate }}
                />
              </Grid>
              <Grid item xs={12} sm={6} md={6}>
                <InputField
                  name={'creationDateTo'}
                  label={'Date To'}
                  placeholder={`Enter Date To`}
                  type={'date'}
                  control={control}
                  size='small'
                  fullWidth
                  // @ts-ignore
                  InputLabelProps={{ shrink: true }}
                  inputProps={{ min: minDate, max: maxDate }}
                />
              </Grid>
            </Grid>

            <Box sx={{ display: 'flex', gap: 1.5, mt: 4, flexWrap: 'wrap' }}>
              <LoadingButton
                variant='contained'
                startIcon={<SearchIcon fontSize='small' />}
                type='submit'
                loading={store.status === 'pending'}
              >
                Search
              </LoadingButton>

              <LoadingButton variant='outlined' onClick={handleClear}>
                Clear
              </LoadingButton>
            </Box>
          </form>
        </StyledSearchCard>

        {/* Results */}
        {store.entities.length && hasSearched ? (
          <Table />
        ) : (
          store.status == 'success' && hasSearched && (
            <Typography variant='body2' color='red' sx={{ p: 4, textAlign: 'center' }}>
              No record found.
            </Typography>
          )
        )}
      </Grid>
    </Grid>
  )
}

Page.acl = {
  action: 'itsHaveAccess',
  subject: 'admin-maintenance-audit-logging-page'
}

export default Page

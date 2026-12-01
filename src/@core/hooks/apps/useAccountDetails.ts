import { useDispatch, useSelector } from 'react-redux'
import { AppDispatch, RootState } from 'src/store'
import { clearAll, fetchAccountDetailsAction } from 'src/store/apps/account-details'

const useAccountDetails = () => {
  const dispatch = useDispatch<AppDispatch>()
  const { details, status, error } = useSelector((state: RootState) => state.accountDetails)

  const fetchDetails = (userId: string, accountNo: string) =>
    dispatch(fetchAccountDetailsAction({ userId, accountNo })).unwrap()

  return {
    details,
    status,
    error,
    isLoading: status === 'pending',
    fetchDetails,
    clearAll: () => dispatch(clearAll())
  }
}

export default useAccountDetails

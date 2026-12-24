import { useDispatch, useSelector } from 'react-redux'
import { AppDispatch, RootState } from 'src/store'
import { fetchInqOfttListAction, fetchInqOfttDetailAction, clearDetail } from 'src/store/apps/inq-oftt'
import { InqOfttInquiryPayload } from 'src/types/apps/inqOftt'

const useInqOftt = () => {
  const dispatch = useDispatch<AppDispatch>()
  const { list, listStatus, detail, detailStatus } = useSelector((state: RootState) => state.inqOftt)

  return {
    list,
    detail,
    isListLoading: listStatus === 'pending',
    isDetailLoading: detailStatus === 'pending',
    fetchList: () => dispatch(fetchInqOfttListAction()),
    fetchDetail: (payload: InqOfttInquiryPayload) => dispatch(fetchInqOfttDetailAction(payload)),
    clearDetail: () => dispatch(clearDetail())
  }
}

export default useInqOftt
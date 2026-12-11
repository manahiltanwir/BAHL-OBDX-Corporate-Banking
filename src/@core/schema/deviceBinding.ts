import * as yup from 'yup'

export default {
  add: yup.object().shape({
    userId: yup.string().required(),
    deviceId: yup.string().required(),
    createdBy: yup.string().required(),
  })
}

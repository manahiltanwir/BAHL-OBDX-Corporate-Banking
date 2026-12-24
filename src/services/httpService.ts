import axios from 'axios'

// ** Config
import authConfig from 'src/configs/auth'
import { triggerGlobalOtpVerification } from 'src/context/OtpContext'
import { triggerGlobalApprovalRequired } from 'src/context/ApprovalRequiredContext'
import { tokenStore } from 'src/context/AuthContext'

const instance = axios.create({
  baseURL: 'http://10.90.92.89:49500', // INTERNAL
  // baseURL: 'http://10.205.5.96:49500', // QA
  // baseURL: 'http://10.200.131.185:49500', // QA-PAKISTAN
  
  timeout: 100000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json'
  }
})

// Add a request interceptor
instance.interceptors.request.use(function (config: any) {
  const storedToken = tokenStore.getAccessToken()

  config.headers = {
    ...config.headers,
    ...(storedToken ? { authorization: `Bearer ${storedToken}` } : {})
  }

  return config
})

instance.interceptors.response.use(
  async response => {
    const originalRequest = response.config as any

    if (response.data && response.data.status === 'PENDING_APPROVAL') {
      if (originalRequest && !originalRequest?._approvalShown) {
        originalRequest._approvalShown = true

        try {
          const finalResponseAfterClick = await triggerGlobalApprovalRequired(originalRequest, response)

          return finalResponseAfterClick
        } catch (popupError) {
          return response
        }
      }
    }

    return response
  },
  async error => {
    const originalRequest = error.config

    if (originalRequest && originalRequest._isResendRequest) {
      return Promise.reject(error)
    }

    if (error.response && error.response.data?.error_code === 'OTP_REQUIRED' && !originalRequest._otpRetry) {
      originalRequest._otpRetry = true

      try {
        const finalSuccessResponse = await triggerGlobalOtpVerification(originalRequest, error)

        return finalSuccessResponse
      } catch (otpError) {
        return Promise.reject(otpError)
      }
    }

    if (error.response && error.response.data?.error_code === 'INVALID_REQUEST' && !originalRequest._retry) {
      debugger
      originalRequest._retry = true

      try {
        const currentAccessToken = tokenStore.getAccessToken()
        const currentRefreshToken = tokenStore.getRefreshToken()
        const refreshResponse = await axios.post(
          `${originalRequest.baseURL}/auth-server/auth/refreshAccessToken?${authConfig.refreshTokenKeyName}=${currentRefreshToken}`,
          {},
          {
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/json',
              Authorization: `Bearer ${currentAccessToken}`
            }
          }
        )

        const newAccessToken = refreshResponse.data.accessToken
        const newRefreshToken = refreshResponse.data.refreshToken

        tokenStore.setTokens({
          accessToken: newAccessToken,
          refreshToken: newRefreshToken
        })

        originalRequest.headers['authorization'] = `Bearer ${newAccessToken}`

        return instance(originalRequest)
      } catch (refreshError) {
        tokenStore.clearTokens()
        localStorage.removeItem('userData')
        window.location.href = '/login'

        return new Promise(() => {})
      }
    }
    return Promise.reject(error)
  }
)

export default instance

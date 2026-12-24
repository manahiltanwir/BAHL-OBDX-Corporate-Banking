import { useEffect, useState } from 'react'
import { getOfttCurrencyExchange } from 'src/services'
import { getCurrencyNumericCode } from 'src/@core/utils/currencyCodes'

const useCurrencyExchangeRate = (accountCurrency: string, txnCurrency: string) => {
  const isSameCurrency = accountCurrency === txnCurrency
  const code = getCurrencyNumericCode(txnCurrency)
  const [result, setResult] = useState<{ code: string; rate: number | null } | null>(null)

  useEffect(() => {
    if (isSameCurrency || !code) return

    let active = true
    setResult(null)

    getOfttCurrencyExchange({ currencyCode: Number(code) })
      .then(({ data: body }) => {
        const rate = Number(body?.data?.forexCurrencyExchangeRates?.[0]?.spotSelRate)
        const isValid = String(body?.status).toUpperCase() === 'SUCCESS' && rate > 0

        if (active) setResult({ code, rate: isValid ? rate : null })
      })
      .catch(() => {
        if (active) setResult({ code, rate: null })
      })

    return () => {
      active = false
    }
  }, [isSameCurrency, code])

  if (isSameCurrency) return { exchangeRate: 1, isRateLoading: false }

  const current = result?.code === code ? result : null

  return { exchangeRate: current?.rate ?? null, isRateLoading: Boolean(code) && !current }
}

export default useCurrencyExchangeRate
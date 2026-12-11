export function getBrowserInfo() {
  const ua = navigator.userAgent

  const edgeMatch = ua.match(/Edg\/(\d+)/)
  if (edgeMatch) {
    return { name: 'Microsoft Edge', version: edgeMatch[1] }
  }

  const chromeMatch = ua.match(/Chrome\/(\d+)/)
  if (chromeMatch) {
    return { name: 'Chrome', version: chromeMatch[1] }
  }

  const safariMatch = ua.match(/Version\/(\d+).*Safari/)
  if (safariMatch) {
    return { name: 'Safari', version: safariMatch[1] }
  }

  const firefoxMatch = ua.match(/Firefox\/(\d+)/)
  if (firefoxMatch) {
    return { name: 'Firefox', version: firefoxMatch[1] }
  }

  return { name: 'Unknown', version: '0' }
}

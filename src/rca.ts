export type RcaEvent = {
  event: string
  timestamp: string
  app: string
  environment: string
  commitSha: string
  variation: 'control' | 'regression'
  [key: string]: unknown
}

export function buildRcaEvent(
  event: string,
  variation: 'control' | 'regression',
  commitSha: string,
  environment: string,
  payload: Record<string, unknown> = {},
): RcaEvent {
  return {
    event,
    timestamp: new Date().toISOString(),
    app: 'haven-storefront-demo',
    environment,
    commitSha,
    variation,
    ...payload,
  }
}

export function subtotalFor(items: Array<{ price: number; quantity: number }>) {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0)
}

export function initVwo(accountId: string) {
  if (!accountId || document.getElementById('vwo-smartcode')) return
  const script = document.createElement('script')
  script.id = 'vwo-smartcode'
  script.type = 'text/javascript'
  script.async = true
  script.src = `https://dev.visualwebsiteoptimizer.com/j.php?a=${encodeURIComponent(accountId)}&u=${encodeURIComponent(location.href)}&f=-1&vn=1`
  document.head.appendChild(script)
}

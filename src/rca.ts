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

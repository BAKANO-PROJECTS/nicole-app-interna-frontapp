interface DeliveryDetails {
  deliveryDate?: string | null
  deliveryTime?: string | null
  deliveryType?: string
  deliveryValue?: number | null
  clientLink?: { plannedType?: string; estimatedDeliveryValue?: number | null }
}

// deliveryDate representa el día del calendario en UTC. createdAt sí es un instante real.
function scheduleParts(order: DeliveryDetails) {
  if (!order.deliveryDate) return null
  const day = new Date(order.deliveryDate)
  if (!Number.isFinite(day.getTime())) return null
  const date = day.toISOString().slice(0, 10).split('-').reverse().join('/')
  const legacyTime = day.getUTCHours() || day.getUTCMinutes() ? day.toISOString().slice(11, 16) : ''
  const time = order.deliveryTime?.trim() || legacyTime
  return { date, time }
}

export function deliverySchedule(order: DeliveryDetails): string {
  const parts = scheduleParts(order)
  if (!parts) return ''
  return [parts.date, parts.time].filter(Boolean).join(', ')
}

export function scheduleMessage(order: DeliveryDetails): string[] {
  const parts = scheduleParts(order)
  if (!parts) return ['📅 Fecha por definir']
  return [`📅 Fecha: ${parts.date}`, ...(parts.time ? [`🕐 Hora: ${parts.time}`] : [])]
}

export function deliveryAmount(order: DeliveryDetails, estimated = false): string {
  const type = estimated ? order.clientLink?.plannedType : order.deliveryType
  if (type !== 'delivery') return ''
  const value = order.deliveryValue ?? (estimated ? order.clientLink?.estimatedDeliveryValue : null)
  if (value == null || !Number.isFinite(value) || value < 0) return ''
  return `$${value.toFixed(2)}`
}

export function deliveryMessage(order: DeliveryDetails, estimated = false): string[] {
  const amount = deliveryAmount(order, estimated)
  if (!amount) return []
  const label = estimated ? 'Delivery estimado (incluido en el total)' : 'Valor del delivery'
  return [`🛵 ${label}: ${amount}`]
}

export const isShippingLine = (name?: string) => /delivery|env[ií]o/i.test(name || '')

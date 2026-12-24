interface DeliveryDetails {
  contificoSource?: 'nicole' | 'sucree'
  deliveryDate?: string | null
  deliveryTime?: string | null
  deliveryType?: string
  deliveryValue?: number | null
  clientLink?: { plannedType?: string; estimatedDeliveryValue?: number | null }
}

// deliveryDate representa el día del calendario en UTC. createdAt sí es un instante real.
const ecuadorClock = new Intl.DateTimeFormat('es-EC', {
  timeZone: 'America/Guayaquil',
  day: '2-digit', month: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
})

export function orderTimestamp(value?: string | null): string {
  if (!value) return ''
  const instant = new Date(value)
  if (!Number.isFinite(instant.getTime())) return ''
  const parts = Object.fromEntries(ecuadorClock.formatToParts(instant).map(p => [p.type, p.value]))
  return `${parts.day}/${parts.month}/${parts.year}, ${parts.hour}:${parts.minute}`
}

export function deliveryCalendarDate(value?: string | null): string {
  return scheduleParts({ deliveryDate: value })?.date ?? ''
}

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
  if (order.contificoSource === 'sucree' && value < 0.01) return ''
  return `$${value.toFixed(2)}`
}

export function deliveryMessage(order: DeliveryDetails, estimated = false): string[] {
  const amount = deliveryAmount(order, estimated)
  if (!amount) return []
  const label = estimated ? 'Delivery estimado (incluido en el total)' : 'Valor del delivery'
  return [`🛵 ${label}: ${amount}`]
}

export const isShippingLine = (name?: string) => /delivery|env[ií]o/i.test(name || '')

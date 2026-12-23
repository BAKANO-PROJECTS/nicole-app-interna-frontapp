import type { Action, Mark, TrackingRow, Stage, Board } from './types'

const time = new Intl.DateTimeFormat('es-EC', {
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'America/Guayaquil'
})

export function localTime(value?: string) {
  return value && Number.isFinite(Date.parse(value)) ? time.format(new Date(value)) : ''
}

export function nextDate(date: string, days: number) {
  const day = new Date(date + 'T00:00:00Z')
  day.setUTCDate(day.getUTCDate() + days)
  return day.toISOString().slice(0, 10)
}

export const statusText: Record<Mark['state'], string> = {
  accepted: 'Aceptado por CRM',
  manual: 'Registrado a mano',
  pending: 'Pendiente',
  processing: 'En proceso',
  error: 'Falló',
  unknown: 'Sin confirmar',
  blocked: 'Bloqueado'
}

export const stages: { key: Stage; label: string; template: string }[] = [
  { key: 'production', label: 'Producción', template: 'pedido_hoy_produccion' },
  { key: 'pickup', label: 'Retiro', template: 'pedido_listo_retiro' },
  { key: 'route', label: 'En camino', template: 'pedido_en_camino' },
  { key: 'thanks', label: 'Gracias', template: 'pedido_agradecimiento' }
]

export const deliveryText: Record<NonNullable<Mark['delivery']>, string> = {
  sent: 'Enviado',
  delivered: 'Entregado al celular',
  read: 'Leído',
  failed: 'Envío fallido',
  queued: 'En cola',
  unknown: 'Sin verificar'
}

export const deliveryGroups = {
  sent: 'Enviados',
  delivered: 'Entregados',
  read: 'Leídos',
  failed: 'Fallidos',
  unknown: 'Sin verificar'
}

export const hasFailure = (m: Mark) => m.delivery === 'failed' || m.state === 'error'

function deliveryBucket(m: Mark): keyof typeof deliveryGroups | undefined {
  if (hasFailure(m)) return 'failed'
  if (m.delivery && m.delivery !== 'queued') return m.delivery
  if (m.delivery === 'queued' || !['pending', 'blocked'].includes(m.state)) return 'unknown'
}

// Una observación por aviso. La recepción comercial del pedido es un evento aparte.
export function summarize(rows: TrackingRow[]) {
  const blank = () => ({ sent: 0, delivered: 0, read: 0, failed: 0, unknown: 0 })
  const counts = { production: blank(), pickup: blank(), route: blank(), thanks: blank() }
  const totals = blank()
  function add(stage: Stage, mark: Mark) {
    const bucket = deliveryBucket(mark)
    if (!bucket) return
    counts[stage][bucket]++
    totals[bucket]++
  }
  for (const row of rows) {
    add('production', row.m1)
    add(row.type === 'retiro' ? 'pickup' : 'route', row.m2)
    add('thanks', row.thanks)
  }
  return { counts, totals }
}

export function trialMark(board: Pick<Board, 'trials' | 'tests'>, stage: Stage): Mark | undefined {
  const trial = board.trials?.find(t => t.stage === stage)
  if (trial) return trial.mark
  if (board.tests?.includes(stage)) return { state: 'accepted' }
}

export function hasIncident(row: TrackingRow) {
  return row.alerts.length > 0 || [row.m1, row.m2, row.thanks].some(m =>
    hasFailure(m) || m.delivery === 'unknown' || ['blocked', 'unknown'].includes(m.state))
}

export const filters = {
  all: 'Todos',
  m1: 'Falta M1',
  m2: 'Falta M2',
  thanks: 'Por agradecer',
  failed: 'Avisos fallidos',
  incidents: 'Alertas',
  paused: 'Pausados',
  balance: 'Con saldo',
  delivered: 'Pedidos entregados'
}

export type Filter = keyof typeof filters

export const isDelivered = (row: TrackingRow) => !!(row.delivered || row.deliveredAt)
const due = (mark: Mark) => !['manual', 'accepted'].includes(mark.state)

export function matches(row: TrackingRow, filter: Filter) {
  switch (filter) {
    case 'all': return true
    case 'm1': return due(row.m1)
    case 'm2': return due(row.m2)
    case 'thanks': return isDelivered(row) && due(row.thanks)
    case 'failed': return [row.m1, row.m2, row.thanks].some(hasFailure)
    case 'incidents': return hasIncident(row)
    case 'paused': return row.paused
    case 'balance': return row.balance > 0
    case 'delivered': return isDelivered(row)
  }
}

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

export function searchRow(row: TrackingRow, query: string) {
  const value = plain(query)
  if (!value) return true
  const digits = value.replace(/\D/g, '').replace(/^0/, '')
  return [row.code, row.name, row.recipient, row.phone, row.responsible, row.branch, row.type]
    .some(text => plain(text || '').includes(value)) ||
    (digits.length > 2 && /^[\d\s+()-]+$/.test(value) && row.phone.replace(/\D/g, '').includes(digits))
}

export const labels: Record<Action, string> = {
  ready: 'Listo para retirar',
  depart: 'Motorizado en camino',
  delivered: 'Confirmar entrega',
  manual1: 'Registrar M1',
  manual2: 'Registrar M2',
  manual3: 'Registrar gracias',
  pause: 'Pausar avisos',
  resume: 'Reanudar avisos',
  retry: 'Reintentar aviso'
}

export function templates(row: TrackingRow) {
  return {
    manual1: 'pedido_hoy_produccion',
    manual2: row.type === 'retiro' ? 'pedido_listo_retiro' : 'pedido_en_camino',
    manual3: 'pedido_agradecimiento'
  }
}

export const productionLabel: Record<string, string> = {
  PENDING: 'Pendiente',
  DELAYED: 'Retrasada',
  IN_PROCESS: 'En proceso',
  FINISHED: 'Terminada'
}

export function promptText(row: TrackingRow, action: Action, live: boolean) {
  const notice = live && !row.paused ? ' El CRM podrá procesar el aviso correspondiente.' : ''
  switch (action) {
    case 'ready': return 'Confirma que la tienda ya tiene el pedido completo y listo para retirar.' + notice
    case 'depart': return 'Confirma que el motorizado ya salió hacia el cliente.' + notice
    case 'delivered': return 'Confirma que el cliente ya recibió el pedido. Se registrará la hora actual.' + notice
    case 'pause': return 'Se pausarán los próximos avisos de este pedido. Los ya procesados no se pueden cancelar.'
    case 'resume': return 'El pedido volverá al seguimiento.' + notice
    case 'retry': return 'Comprueba en el CRM que el aviso fallido no se haya enviado antes de reintentarlo.'
    default: return `Verifica en el CRM que ya se envió ${templates(row)[action]} por WhatsApp. Aquí solo se registrará el envío.`
  }
}

export function internalPhone(value: string) {
  const clean = value.trim().replace(/[\s()-]/g, '')
  const mobile = clean.replace(/^(?:\+?593|0)(?=9\d{8}$)/, '')
  return /^9\d{8}$/.test(mobile) && mobile !== '999999999' ? '+593' + mobile : ''
}

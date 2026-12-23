import type { Action, Mark, TrackingRow } from './types'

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

export function hasIncident(row: TrackingRow) {
  return row.alerts.length > 0 || [row.m1, row.m2, row.thanks].some(m =>
    ['error', 'blocked', 'unknown'].includes(m.state))
}

export const filters = {
  all: 'Todos',
  m1: 'Falta M1',
  m2: 'Falta M2',
  thanks: 'Por agradecer',
  incidents: 'Alertas',
  paused: 'Pausados',
  balance: 'Con saldo',
  delivered: 'Entregados'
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

import { parseECTDate } from '@/utils/dateUtils'

/**
 * Estado visible del link de gestión de entrega de un pedido (contrato v8).
 * El backend guarda PENDING / COMPLETED; "vencido" sale de `expiresAt`.
 */
export type ClientLinkState = 'PENDING' | 'COMPLETED' | 'EXPIRED'

export function clientLinkState(order: any): ClientLinkState | null {
  const link = order?.clientLink
  if (!link?.token) return null
  if (link.status === 'COMPLETED') return 'COMPLETED'
  if (link.expiresAt && new Date(link.expiresAt).getTime() < Date.now()) return 'EXPIRED'
  return 'PENDING'
}

/** Pedido cobrado que todavía espera que el cliente llene el link (sin fecha de entrega). */
export function isAwaitingClient(order: any): boolean {
  const state = clientLinkState(order)
  return state === 'PENDING' || state === 'EXPIRED'
}

export const CLIENT_LINK_LABELS: Record<ClientLinkState, string> = {
  PENDING: 'Pendiente del cliente',
  COMPLETED: 'Completado por el cliente',
  EXPIRED: 'Link vencido'
}

/** Texto para la fecha de entrega cuando todavía no la eligió el cliente. */
export const DATE_PENDING_LABEL = 'Por definir · cliente'

const stores = {
  nicole: {
    name: 'Nicole Pastry Arts',
    url: (import.meta.env.VITE_TIENDA_URL || 'https://nicole.com.ec').replace(/\/+$/, '')
  },
  sucree: { name: 'Sucrée', url: 'https://sucree.com.ec' }
}

/** La marca la determina el pedido, incluso si el asesor maneja ambos catálogos. */
export function clientLinkStore(order: any) {
  const source = order?.contificoSource || order?.products?.[0]?.source
  return source === 'sucree' ? stores.sucree : stores.nicole
}

export function clientLinkUrl(order: any): string {
  const token = order?.clientLink?.token
  if (!token) return ''
  return `${clientLinkStore(order).url}/pedido/${token}`
}

function greeting(order: any): string {
  // Una venta solo con WhatsApp puede llevar «Cliente 09…» como nombre interno.
  const name = String(order?.clientLink?.buyer?.name ?? order?.customerName ?? '').trim().split(/\s+/)[0]
  return `¡Hola${name ? ` ${name}` : ''}! Gracias por tu compra en ${clientLinkStore(order).name}.`
}

const isShippingLine = (name?: string) => /delivery|env[ií]o/i.test(String(name || ''))

/**
 * Mensaje para pegar en WhatsApp. Mismo texto que arma el backend al crear la
 * venta (`clientWhatsappMessage`), para reenviarlo desde el detalle del pedido.
 */
export function clientLinkMessage(order: any): string {
  const link = order?.clientLink || {}
  const items = (order?.products || [])
    .filter((p: any) => !isShippingLine(p.name))
    .map((p: any) => `• ${p.quantity} x ${p.name}`)
    .join('\n')
  const what = link.plannedType === 'delivery' ? 'la dirección de entrega (con el pin en el mapa)' : 'la tienda donde lo retiras'
  return [
    greeting(order),
    '',
    `Total de tu pedido: $${Number(order?.totalValue || 0).toFixed(2)}`,
    items,
    '',
    `Ahora completa en este link ${what}, la fecha y hora, y tus datos si necesitas factura:`,
    clientLinkUrl(order),
    '',
    'Consulta los horarios disponibles en el enlace. El enlace vence en 7 días.'
  ].join('\n')
}

/**
 * Mensaje para cuando el cliente ya completó el link: confirma lo agendado y le deja
 * el mismo link para que revise su pedido cuando quiera.
 */
export function clientLinkCompletedMessage(order: any): string {
  const day = order?.deliveryDate
    ? parseECTDate(order.deliveryDate).toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' })
    : ''
  const when = [day, order?.deliveryTime?.replace(':', 'h')].filter(Boolean).join(', ')
  const where = order?.deliveryType === 'delivery'
    ? `🛵 Entrega en ${order?.deliveryAddress || 'la dirección que nos diste'}`
    : `📍 Retiro en ${order?.branch || 'la tienda que elegiste'}`
  return [
    greeting(order),
    '',
    'Tu pedido quedó agendado:',
    ...(when ? [`📅 ${when}`] : []),
    where,
    '',
    'En este link puedes revisar tu pedido cuando quieras:',
    clientLinkUrl(order),
    '',
    'Si necesitas cambiar algo, escríbenos por aquí.'
  ].join('\n')
}

/**
 * Copia al portapapeles. Si el navegador no deja (http, permisos), usa un
 * textarea oculto. Devuelve false solo si ninguna de las dos funciona.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {
      ok = false
    }
    document.body.removeChild(area)
    return ok
  }
}

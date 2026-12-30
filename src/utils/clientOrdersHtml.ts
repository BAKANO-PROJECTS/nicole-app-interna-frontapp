import { formatECT } from '@/utils/dateUtils'

/**
 * Pedidos de clientes para el PDF de la Orden de Entrega: uno por fila, en orden de hora de entrega,
 * con todas sus notas. Va en hojas aparte, debajo de los totales, para que Producción lea un solo documento.
 */

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export interface ClientOrderPlace { label: string; address?: string; color: string }

const isDelivery = (name: unknown) => String(name || '').trim().toLowerCase() === 'delivery'

/** Minutos desde las 00:00; sin hora (o ilegible) va al final. */
const minutes = (time: unknown) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(time || '').trim())
  return m ? Number(m[1]) * 60 + Number(m[2]) : Number.MAX_SAFE_INTEGER
}

const dayOf = (o: any) => (o.deliveryDate ? String(o.deliveryDate).slice(0, 10) : '9999-99-99')

/** Comentario del pedido (sin los datos de la tienda online) y la nota de cada producto. */
export function orderNotes(o: any): string[] {
  const comments = String(o.comments || '')
    .split('\n')
    .map(s => s.trim())
    .filter(s => s && !/^(compra|email|c[ée]dula|pago):/i.test(s))
  const products = (o.products || [])
    .filter((p: any) => String(p.customerNote || '').trim())
    .map((p: any) => `${p.name}: ${String(p.customerNote).trim()}`)
  return [...comments, ...products]
}

export function sortByDeliveryTime(orders: any[]): any[] {
  return [...orders].sort((a, b) =>
    dayOf(a).localeCompare(dayOf(b)) ||
    minutes(a.deliveryTime) - minutes(b.deliveryTime) ||
    String(a.customerName || '').localeCompare(String(b.customerName || '')))
}

export function clientOrdersHtml(orders: any[], placeOf: (o: any) => ClientOrderPlace): string {
  if (!orders.length) return ''
  const severalDays = new Set(orders.map(dayOf)).size > 1
  const lines = (items: string[]) => items.map(i => `<div>${esc(i)}</div>`).join('')

  const rows = sortByDeliveryTime(orders).map(o => {
    const place = placeOf(o)
    const products = (o.products || []).filter((p: any) => !isDelivery(p.name)).map((p: any) => `${p.quantity} ${p.name}`)
    const notes = orderNotes(o)
    const date = severalDays ? `<div class="date">${esc(o.deliveryDate ? formatECT(o.deliveryDate, false) : 'Sin fecha')}</div>` : ''
    return `<tr><td class="time">${date}${esc(o.deliveryTime || '—')}</td>` +
      `<td><b>${esc(String(o.customerName || '').trim())}</b></td>` +
      `<td style="background:#${place.color}"><b>${esc(place.label)}</b>${place.address ? `<div>${esc(place.address)}</div>` : ''}</td>` +
      `<td class="products">${lines(products)}</td>` +
      `<td class="${notes.length ? 'notes' : ''}">${lines(notes)}</td>` +
      '<td><span class="check"></span></td></tr>'
  }).join('')

  const count = `${orders.length} pedido${orders.length === 1 ? '' : 's'}`
  return `<div class="orders-page"><table id="client-orders">
<colgroup><col style="width:9%"><col style="width:16%"><col style="width:22%"><col style="width:22%"><col style="width:26%"><col style="width:5%"></colgroup>
<thead><tr><th class="title" colspan="6">PEDIDOS DE CLIENTES · ${count}</th></tr>
<tr><th>HORA</th><th>CLIENTE</th><th>VA A</th><th>PRODUCTOS</th><th>NOTAS</th><th>✓</th></tr></thead>
<tbody>${rows}</tbody></table></div>`
}

/** Letra a tamaño fijo (no se encoge como los totales), encabezado en cada hoja y filas sin cortar. */
export const CLIENT_ORDERS_CSS = `
.orders-page { page-break-before: always; break-before: page; }
#client-orders { width: 100%; font-size: 10pt; }
#client-orders td, #client-orders th { border: 1px solid #D9DEE7; padding: 5px 6px; text-align: left; vertical-align: top; line-height: 1.25; overflow-wrap: anywhere; }
#client-orders th { background: #1E293B; color: #fff; font-size: 9pt; }
#client-orders th.title { background: #6D28D9; font-size: 12pt; }
#client-orders tr { break-inside: avoid; }
#client-orders .time { font-size: 12pt; font-weight: 700; }
#client-orders .date { font-size: 8pt; }
#client-orders .products { font-weight: 700; }
#client-orders .notes { background: #FFFBEB; color: #92400E; font-weight: 700; }
#client-orders div + div { margin-top: 3px; }
#client-orders .check { display: block; width: 14px; height: 14px; border: 1.5px solid #1E293B; }
`

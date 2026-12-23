import { deliveryMessage, scheduleMessage, isShippingLine } from './orderDelivery'

export function generateOrderSummary(order: any): string {
  const fee = deliveryMessage(order)
  const products = order.products
    .filter((p: any) => !fee.length || !isShippingLine(p.name))
    .map((p: any) => `- ${p.quantity}x ${p.name}${p.features?.length ? ` (${p.features.join(', ')})` : ''}`)

  const isDelivery = order.deliveryType === 'delivery'
  const location = isDelivery
    ? order.deliveryAddress || 'Dirección no especificada'
    : `Retiro en local - ${order.branch || 'Principal'}`

  return [
    '✅ *Pedido confirmado*',
    '',
    `👤 Nombre: ${order.customerName}`,
    `📱 Celular: ${order.customerPhone || 'N/A'}`,
    '',
    '🧁 *Pedido*',
    ...products,
    '',
    isDelivery ? '📦 *Entrega a domicilio*' : '🏬 *Retiro en local*',
    ...scheduleMessage(order),
    ...fee,
    `📍 Ubicación: ${location}`,
    ...(isDelivery && order.googleMapsLink ? [`🗺️ Mapa: ${order.googleMapsLink}`] : []),
    '',
    '🧾 *Facturación*',
    `Dirección factura: ${order.invoiceData?.address || 'N/A'}`,
    `Cédula o RUC: ${order.invoiceData?.ruc || 'N/A'}`,
    `Correo: ${order.invoiceData?.email || 'N/A'}`
  ].join('\n')
}

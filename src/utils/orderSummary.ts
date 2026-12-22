import { deliveryMessage, deliverySchedule, isShippingLine } from './orderDelivery'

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
    '*⚜Confirmado su pedido⚜*',
    `Nombre: ${order.customerName}`,
    `Dirección factura: ${order.invoiceData?.address || 'N/A'}`,
    `Retiro/Entrega: ${isDelivery ? 'Entrega a domicilio' : 'Retiro en local'}`,
    'Pedido:',
    ...products,
    ...fee,
    `Fecha y Hora: ${deliverySchedule(order) || 'Por definir (cliente)'}`,
    `Celular: ${order.customerPhone || 'N/A'}`,
    `Cédula o RUC: ${order.invoiceData?.ruc || 'N/A'}`,
    `Correo: ${order.invoiceData?.email || 'N/A'}`,
    `Ubicación: ${location}`,
    ...(isDelivery && order.googleMapsLink ? [`Link: ${order.googleMapsLink}`] : [])
  ].join('\n')
}

import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createServer } from 'vite'

// Usa el mismo resolvedor y las variables de import.meta.env de la aplicación.
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
after(() => vite.close())
const { generateOrderSummary } = await vite.ssrLoadModule('/src/utils/orderSummary.ts')
const { clientLinkCompletedMessage, clientLinkMessage } = await vite.ssrLoadModule('/src/utils/clientLink.ts')

const order = {
  customerName: 'Cliente de prueba',
  deliveryType: 'delivery',
  deliveryDate: '2026-12-23T00:00:00.000Z',
  deliveryTime: '10:00',
  deliveryValue: 9,
  createdAt: '2026-12-22T01:38:00.000Z',
  totalValue: 20.50,
  products: [{ name: 'Torta', quantity: 1 }, { name: 'Delivery', quantity: 1 }],
  clientLink: { token: 'ejemplo', plannedType: 'delivery', estimatedDeliveryValue: 6 }
}

test('el resumen y la confirmación muestran la fecha y tarifa finales una sola vez', () => {
  const summary = generateOrderSummary(order)
  const confirmation = clientLinkCompletedMessage(order)
  assert.match(summary, /1x Torta/)
  for (const text of [summary, confirmation]) {
    assert.match(text, /📅 Fecha: 23\/12\/2026\n🕐 Hora: 10:00/)
    assert.equal(text.match(/delivery/gi)?.length, 1)
    assert.match(text, /🛵 Valor del delivery: \$9\.00/)
    assert.doesNotMatch(text, /\$6\.00/)
  }
})

test('el enlace pendiente solo comunica la estimación incluida en el total', () => {
  const text = clientLinkMessage({ ...order, deliveryDate: null })
  assert.match(text, /🛵 Delivery estimado \(incluido en el total\): \$9\.00/)
  assert.doesNotMatch(text, /10:00|2026|1 x Delivery/)
})

test('el retiro no indica un cargo ni transforma la medianoche UTC en hora de retiro', () => {
  const pickup = { ...order, deliveryType: 'retiro', products: [order.products[0]], deliveryTime: null }
  const text = generateOrderSummary(pickup)
  assert.match(text, /📅 Fecha: 23\/12\/2026\n/)
  assert.doesNotMatch(text + clientLinkCompletedMessage(pickup), /delivery|\$9|00:00/i)
})

test('sin fecha o importe se omiten valores ficticios y se distingue un envío a cero', () => {
  const missing = { ...order, deliveryDate: null, deliveryValue: null, products: [] }
  assert.match(generateOrderSummary(missing), /Fecha por definir/)
  assert.doesNotMatch(clientLinkCompletedMessage(missing), /\$|10:00/)
  assert.match(generateOrderSummary({ ...missing, deliveryValue: 0 }), /\$0\.00/)
})

const { deliveryCalendarDate, deliverySchedule, deliveryAmount, orderTimestamp } =
  await vite.ssrLoadModule('/src/utils/orderDelivery.ts')

test('el reporte conserva el día de entrega y el registro usa la hora de Ecuador', () => {
  assert.equal(deliveryCalendarDate(order.deliveryDate), '23/12/2026')
  assert.equal(deliveryCalendarDate('2026-12-23'), '23/12/2026')
  assert.equal(deliverySchedule(order), '23/12/2026, 10:00')
  assert.equal(orderTimestamp(order.createdAt), '21/12/2026, 20:38')
  assert.equal(orderTimestamp('2027-01-01T04:59:00Z'), '31/12/2026, 23:59')
  assert.equal(orderTimestamp('2027-01-01T05:00:00Z'), '01/01/2027, 00:00')
  assert.equal(deliveryCalendarDate(null), '')
  assert.equal(deliveryCalendarDate('sin fecha'), '')
  assert.equal(orderTimestamp('sin fecha'), '')
})

test('el valor definitivo no se sustituye por la estimación ni se cobra otra vez', () => {
  assert.equal(deliveryAmount(order), '$9.00')
  const missing = { ...order, deliveryValue: undefined }
  assert.equal(deliveryAmount(missing), '')
  assert.equal(deliveryAmount(missing, true), '$6.00')
  assert.equal(deliveryAmount({ ...order, deliveryValue: 0 }), '$0.00')
  assert.equal(deliveryAmount({ ...order, contificoSource: 'sucree', deliveryValue: 0 }), '')
  assert.equal(deliveryAmount({ ...order, deliveryType: 'retiro' }), '')
})

import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createServer } from 'vite'

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' })
after(() => vite.close())
const { clientOrdersHtml, orderNotes, sortByDeliveryTime } = await vite.ssrLoadModule('/src/utils/clientOrdersHtml.ts')

const order = (customerName, deliveryTime, extra = {}) => ({
  customerName, deliveryTime, deliveryDate: '2026-12-30T05:00:00.000Z', products: [{ name: 'Tiramisu', quantity: 1 }], ...extra,
})
const place = () => ({ label: 'San Marino (retiro)', color: 'DBEAFE' })

test('ordena por día y hora de entrega, y deja al final los que no tienen hora', () => {
  const sorted = sortByDeliveryTime([
    order('Sin hora', undefined), order('Diez', '10:00'), order('Nueve', '9:00'),
    order('Otro día', '08:00', { deliveryDate: '2026-12-31T05:00:00.000Z' }), order('Ocho y media', '08:30'),
  ])
  assert.deepEqual(sorted.map(o => o.customerName), ['Ocho y media', 'Nueve', 'Diez', 'Sin hora', 'Otro día'])
})

test('muestra completas las notas del pedido y de cada producto, sin los datos de la tienda', () => {
  const long = 'x'.repeat(200)
  assert.deepEqual(orderNotes({
    comments: `Compra: 123\nEmail: a@b.c\nBien congelada\n${long}`,
    products: [{ name: 'Arbolito', customerNote: 'Feliz año' }, { name: 'Tiramisu' }],
  }), ['Bien congelada', long, 'Arbolito: Feliz año'])
})

test('no lista el envío como producto y escapa el texto del cliente', () => {
  const html = clientOrdersHtml([order('<img src=x>', '10:00', {
    comments: '<script>1</script>', products: [{ name: 'Tiramisu', quantity: 2 }, { name: 'Delivery', quantity: 1 }],
  })], place)
  assert.match(html, /1 pedido</)
  assert.match(html, /2 Tiramisu/)
  assert.doesNotMatch(html, /1 Delivery|<img|<script/)
})

test('sin pedidos de clientes no agrega hojas', () => {
  assert.equal(clientOrdersHtml([], place), '')
})

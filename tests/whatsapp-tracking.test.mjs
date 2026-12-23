import assert from 'node:assert/strict'
import { test, after } from 'node:test'
import { createServer } from 'vite'

const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom'
})
after(() => vite.close())
const { internalPhone, localTime, matches, nextDate, searchRow, templates, promptText, summarize, trialMark } =
  await vite.ssrLoadModule('/src/views/orders/tracking/tracking.ts')

const row = {
  name: 'María Ortiz', recipient: 'Julia Reyes', phone: '+593912345678', type: 'retiro',
  m1: { state: 'accepted' }, m2: { state: 'pending' }, thanks: { state: 'pending' },
  alerts: [], balance: 0, paused: false
}

test('las horas usan Ecuador y el cambio de fecha no depende de la zona del navegador', () => {
  assert.equal(localTime('2026-12-23T14:30:00.000Z'), '09:30')
  assert.equal(localTime(), '')
  assert.equal(nextDate('2026-12-31', 1), '2027-01-01')
  assert.equal(nextDate('2028-03-01', -1), '2028-02-29')
})

test('la búsqueda admite nombre sin tildes, destinatario y celular local', () => {
  assert.ok(searchRow(row, 'maria'))
  assert.ok(searchRow(row, 'Julia'))
  assert.ok(searchRow(row, '091 234-5678'))
  assert.ok(!searchRow(row, 'otro'))
})

test('los filtros separan el registro CRM, la entrega del pedido y el agradecimiento', () => {
  assert.ok(!matches(row, 'm1'))
  assert.ok(matches(row, 'm2'))
  assert.ok(!matches(row, 'delivered'))
  assert.ok(!matches(row, 'thanks'))
  assert.ok(matches({ ...row, delivered: true }, 'delivered'))
  assert.ok(matches({ ...row, deliveredAt: '2026-12-23T14:00:00Z' }, 'thanks'))
  assert.ok(!matches({ ...row, delivered: true, thanks: { state: 'manual' } }, 'thanks'))
  assert.ok(matches({ ...row, paused: true }, 'paused'))
  assert.ok(matches({ ...row, balance: 0.01 }, 'balance'))
  for (const state of ['unknown', 'error', 'blocked']) {
    assert.ok(matches({ ...row, m1: { state } }, 'incidents'))
  }
})

test('el registro manual identifica la plantilla y no ofrece enviar un segundo aviso', () => {
  assert.equal(templates(row).manual2, 'pedido_listo_retiro')
  const delivery = { ...row, type: 'delivery' }
  assert.equal(templates(delivery).manual2, 'pedido_en_camino')
  assert.match(promptText(delivery, 'manual2', true), /pedido_en_camino.*solo se registrará/)
  assert.doesNotMatch(promptText(row, 'ready', false), /procesar/)
  assert.match(promptText(row, 'ready', true), /procesar/)
})

test('la prueba interna excluye teléfonos de relleno o no ecuatorianos', () => {
  assert.equal(internalPhone('091 234-5678'), '+593912345678')
  assert.equal(internalPhone('+593 912345678'), '+593912345678')
  for (const value of ['0999999999', '9999999999', '021234567', '+14155550000', '', '0912345678x']) {
    assert.equal(internalPhone(value), '')
  }
})

test('el resumen cuenta una vez cada mensaje y separa las dos modalidades de M2', () => {
  const mark = delivery => ({ state: 'accepted', delivery })
  const { counts, totals } = summarize([
    { ...row, m1: mark('sent'), m2: mark('delivered'), thanks: mark('read') },
    { ...row, type: 'delivery', m1: mark('queued'), m2: mark('failed'), thanks: { state: 'blocked' } },
    { ...row, m1: mark('unknown'), m2: { state: 'manual' } },
    row
  ])
  assert.equal(counts.pickup.delivered, 1)
  assert.equal(counts.route.failed, 1)
  assert.equal(counts.production.unknown, 3)
  assert.deepEqual(totals, { sent: 1, delivered: 1, read: 1, failed: 1, unknown: 4 })
})

test('entregar un pedido no demuestra entrega del mensaje y viceversa', () => {
  const receipt = { ...row, m1: { state: 'accepted', delivery: 'delivered' } }
  assert.equal(matches(receipt, 'delivered'), false)
  const failure = { ...row, delivered: true, m2: { state: 'accepted', delivery: 'failed' } }
  assert.ok(matches(failure, 'delivered'))
  assert.ok(matches(failure, 'failed'))
  assert.ok(matches(failure, 'incidents'))
  assert.ok(matches({ ...row, m1: { state: 'error' } }, 'failed'))
  assert.equal(matches(row, 'failed'), false)
})

test('las pruebas antiguas conservan la aceptación sin inventar entrega y ceden al estado real', () => {
  const board = { tests: ['pickup', 'route'], trials: [{ stage: 'route', mark: { state: 'accepted', delivery: 'failed' } }] }
  assert.deepEqual(trialMark(board, 'pickup'), { state: 'accepted' })
  assert.equal(trialMark(board, 'route').delivery, 'failed')
  assert.equal(trialMark(board, 'thanks'), undefined)
})

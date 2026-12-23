import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { test } from 'node:test'

test('una sesión vencida limpia el acceso y permite recuperar el pedido una sola vez', async t => {
  const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' })
  t.after(() => vite.close())
  const { expireSession, takeExpiredOrder } = await vite.ssrLoadModule('/src/composables/useSessionExpired.ts')
  function storage() {
    const values = new Map()
    return {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: key => values.delete(key)
    }
  }

  const orderId = '000000000000000000abc111'
  const paths = []
  globalThis.window = { location: { pathname: '/orders/' + orderId, replace: path => paths.push(path) } }
  Object.defineProperty(globalThis, 'localStorage', { value: storage(), configurable: true })
  Object.defineProperty(globalThis, 'sessionStorage', { value: storage(), configurable: true })
  t.after(() => {
    delete globalThis.window
    delete globalThis.localStorage
    delete globalThis.sessionStorage
  })

  localStorage.setItem('access_token', 'example')
  localStorage.setItem('user_info', JSON.stringify({ _id: 'sales-user' }))
  expireSession('Bearer previous')
  assert.equal(localStorage.getItem('access_token'), 'example')
  assert.deepEqual(paths, [])

  expireSession('Bearer example')
  expireSession('Bearer example')
  assert.deepEqual(paths, ['/login?sesion=vencida'])
  assert.equal(localStorage.getItem('access_token'), null)
  assert.equal(localStorage.getItem('user_info'), null)
  assert.deepEqual(takeExpiredOrder(), { orderId, userId: 'sales-user' })
  assert.equal(takeExpiredOrder(), undefined)

  sessionStorage.setItem('expired-session-order', JSON.stringify({ userId: 'x', orderId: '//example.org' }))
  assert.equal(takeExpiredOrder(), undefined)
})

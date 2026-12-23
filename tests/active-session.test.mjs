import { after, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' })
after(() => vite.close())
const paths = []
const storage = new Map()
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: key => storage.delete(key)
} })
globalThis.window = { location: { pathname: '/orders', replace: path => paths.push(path) } }
const { default: APIBase } = await vite.ssrLoadModule('/src/services/httpBase.ts')
const api = new APIBase()
const renewal = () => vite.ssrLoadModule('/src/composables/useActiveSession.ts')
const hour = 3600
const now = Math.floor(Date.now() / 1000)
function session(age, life = 12) {
  const payload = { iat: now - age * hour, exp: now + (life - age) * hour }
  return 'test.' + Buffer.from(JSON.stringify(payload)).toString('base64url') + '.example'
}
beforeEach(() => {
  storage.clear()
  paths.length = 0
  localStorage.setItem('access_token', session(8))
})
after(() => {
  delete globalThis.window
  delete globalThis.localStorage
})

async function rejectedRequest(data, path = 'reports') {
  api.axiosInstance.defaults.adapter = async config => {
    throw Object.assign(new Error('Unauthorized'), { config, response: { status: 401, data } })
  }
  await assert.rejects(api.get(path))
}

test('un 401 ajeno a la sesión no cierra la aplicación', async () => {
  await rejectedRequest({ message: 'Servicio externo no autorizado' })
  await rejectedRequest({ code: 'SESSION_INVALID' }, 'users/login')
  await rejectedRequest({ message: 'Token inválido o expirado.' }, 'meta-ads/summary')
  assert.deepEqual(paths, [])
  assert.equal(localStorage.getItem('access_token'), session(8))
})

test('solo intenta renovar una sesión activa en su segunda mitad y con margen de extensión', async () => {
  const { shouldRenew } = await renewal()
  assert.equal(shouldRenew(session(1), now), false)
  assert.equal(shouldRenew(session(6), now), true)
  assert.equal(shouldRenew(session(11), now), true)
  assert.equal(shouldRenew(session(12), now), false)
  assert.equal(shouldRenew(session(7, 9), now), false)
  assert.equal(shouldRenew('invalid', now), false)
})

test('las acciones simultáneas comparten la renovación y se conserva la sesión ante un fallo temporal', async () => {
  const { createRenewal } = await renewal()
  let count = 0
  const run = createRenewal(async () => {
    if (++count === 1) throw new Error('offline')
    return session(0)
  })
  await Promise.all([run(now), run(now), run(now + 1)])
  assert.equal(count, 1)
  assert.equal(localStorage.getItem('access_token'), session(8))
  await run(now + 90)
  assert.equal(count, 2)
  assert.equal(localStorage.getItem('access_token'), session(0))
})

test('la respuesta tardía no restaura una sesión cerrada ni pisa otra cuenta', async () => {
  const { createRenewal } = await renewal()
  for (const next of [null, 'other-session']) {
    localStorage.setItem('access_token', session(9))
    const run = createRenewal(async () => {
      if (next) localStorage.setItem('access_token', next)
      else localStorage.removeItem('access_token')
      return session(0)
    })
    await run(now)
    assert.equal(localStorage.getItem('access_token'), next)
  }
})

test('el rechazo explícito de la sesión sigue cerrando el acceso', async () => {
  await rejectedRequest({ code: 'SESSION_INVALID' })
  assert.equal(localStorage.getItem('access_token'), null)
  assert.deepEqual(paths, ['/login?sesion=vencida'])
})

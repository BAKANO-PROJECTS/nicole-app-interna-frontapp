import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createServer } from 'vite'
import { effectScope, nextTick } from 'vue'

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' })
after(() => vite.close())
const { default: service } = await vite.ssrLoadModule('/src/services/order.service.ts')
const { useOrderFilters } = await vite.ssrLoadModule('/src/composables/useOrderFilters.ts')

function setup(t, getOrders) {
  t.mock.method(service, 'getOrders', getOrders)
  const scope = effectScope()
  t.after(() => scope.stop())
  return scope.run(useOrderFilters)
}

test('busca en el rango elegido y permite ampliarlo sin perder marca ni delivery', async t => {
  const queries = []
  const f = setup(t, async query => { queries.push(query); return [] })
  f.deliveryFilter.value = 'all'
  f.brand.value = 'sucree'
  f.filterMode.value = 'custom'
  f.customDate.value = '2026-12-23'
  f.customEndDate.value = '2026-12-24'
  await nextTick()
  const original = queries.at(-1)
  queries.length = 0
  f.periodSearch.value = '  Cliente  '
  await nextTick()
  await f.submitSearch()
  await f.submitSearch()
  assert.deepEqual(queries, [{ ...original, search: 'Cliente' }])
  f.globalSearch.value = f.searchTerm.value
  assert.equal(f.periodSearch.value, '')
  await nextTick()
  assert.deepEqual(queries.at(-1), {
    search: 'Cliente', dateType: 'deliveryDate', deliveryManaged: 'all', brand: 'sucree'
  })
  f.globalSearch.value = '   '
  await nextTick()
  assert.equal(f.searchTerm.value, '')
  assert.deepEqual(queries.at(-1), original)
})

test('descarta respuestas atrasadas y conserva el estado de gestión al cambiar el texto', async t => {
  let resolveFirst
  const f = setup(t, query => query.search === 'A'
    ? new Promise(resolve => { resolveFirst = resolve })
    : Promise.resolve([query]))
  f.deliveryFilter.value = 'false'
  f.periodSearch.value = 'A'
  await nextTick()
  const pending = f.submitSearch()
  f.periodSearch.value = 'Ana'
  await nextTick()
  resolveFirst([{ search: 'A' }])
  await pending
  assert.deepEqual(f.orders.value, [])
  assert.equal(f.isLoading.value, true)
  await f.submitSearch()
  assert.equal(f.orders.value[0].search, 'Ana')
  assert.equal(f.orders.value[0].deliveryManaged, 'false')
  assert.equal(f.isLoading.value, false)
})

test('al elegir un día desde el buscador general se conserva el término y se limita la fecha', async t => {
  const queries = []
  const f = setup(t, async query => { queries.push(query); return [] })
  f.dateType.value = 'createdAt'
  f.globalSearch.value = 'Rosa'
  await nextTick()
  await f.submitSearch()
  assert.deepEqual(queries.at(-1), { dateType: 'createdAt', search: 'Rosa' })
  f.filterMode.value = 'tomorrow'
  await nextTick()
  assert.equal(f.periodSearch.value, 'Rosa')
  assert.equal(f.globalSearch.value, '')
  assert.ok(queries.at(-1).startDate)
  assert.equal(queries.at(-1).startDate, queries.at(-1).endDate)
  assert.equal(queries.at(-1).search, 'Rosa')
  f.globalSearch.value = 'Juan'
  await nextTick()
  await f.submitSearch()
  assert.equal(f.periodSearch.value, '')
  assert.deepEqual(queries.at(-1), { dateType: 'createdAt', search: 'Juan' })
})

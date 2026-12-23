<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import CustomDatePicker from '@/components/ui/CustomDatePicker.vue'
import { useToast } from '@/composables/useToast'
import tracking from '@/services/orderTracking.service'
import TrackingOrder from './TrackingOrder.vue'
import TrackingDashboard from './TrackingDashboard.vue'
import TrackingSetup from './TrackingSetup.vue'
import TrackingConfirm from './TrackingConfirm.vue'
import { filters, matches, nextDate, searchRow } from './tracking'
import type { Filter } from './tracking'
import type { Action, Board, TrackingRow } from './types'

const toast = useToast()
const board = shallowRef<Board>()
const date = ref('')
const search = ref('')
const selected = ref<Filter>('all')
const loading = ref(false)
const failure = ref('')
const saving = ref(false)
const configuring = ref(false)
const decision = shallowRef<{ row: TrackingRow; action: Action }>()
const limit = ref(30)
const updated = ref('')
const busy = computed(() => loading.value || saving.value || configuring.value || !!decision.value)
const rows = computed(() => board.value?.rows || [])
const visible = computed(() => rows.value.filter(row => matches(row, selected.value) && searchRow(row, search.value)))
const tabs = computed(() => (Object.keys(filters) as Filter[]).map(key => ({
  key, label: filters[key], count: rows.value.filter(row => matches(row, key)).length
})))
watch([search, selected, date], () => { limit.value = 30 })

function setBoard(data: Board) {
  board.value = data
  date.value = data.date
  updated.value = new Date().toLocaleTimeString('es-EC', {
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'America/Guayaquil'
  })
}

function errorMessage(err: unknown, fallback: string) {
  const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
  return message || fallback
}

// Una respuesta lenta del sondeo no debe sobrescribir una acción más reciente.
let sequence = 0
let polling = false
async function reload(day = date.value, silent = false) {
  if (busy.value || (silent && polling)) return
  const request = ++sequence
  if (silent) polling = true
  else loading.value = true
  if (day !== date.value) {
    board.value = undefined
    date.value = day
  }
  try {
    const data = await tracking.list(day || undefined)
    if (sequence === request && !decision.value && !configuring.value) {
      setBoard(data)
      failure.value = ''
    }
  } catch (err) {
    if (sequence !== request || decision.value || configuring.value) return
    failure.value = errorMessage(err, 'No se pudo actualizar la lista. Revisa tu conexión.')
    if ((err as { status?: number })?.status === 403) board.value = undefined
  } finally {
    if (silent) polling = false
    else loading.value = false
  }
}

async function confirmAction() {
  if (!decision.value || !board.value || saving.value) return
  const { row, action } = decision.value
  if (!row.actions.includes(action)) return
  ++sequence
  saving.value = true
  try {
    setBoard(await tracking.record(row.id, board.value.date, action))
    toast.success('Registro actualizado para ' + row.code)
  } catch (err) {
    toast.error(errorMessage(err, 'No se pudo confirmar el registro. Revisa el estado antes de repetirlo.'), 6000)
    failure.value = 'Actualiza la lista para comprobar el último estado del pedido.'
  } finally {
    decision.value = undefined
    saving.value = false
  }
}

function refreshVisible() {
  if (!document.hidden && board.value && board.value.date === board.value.today) void reload(date.value, true)
}
let timer: number
onMounted(() => {
  void reload()
  timer = window.setInterval(refreshVisible, 60_000)
  document.addEventListener('visibilitychange', refreshVisible)
})
onUnmounted(() => {
  ++sequence
  window.clearInterval(timer)
  document.removeEventListener('visibilitychange', refreshVisible)
})
</script>

<template>
  <main class="tracking" data-hj-suppress>
    <header>
      <div>
        <h1>Seguimiento WhatsApp</h1>
        <p>Nicole Pastry Arts<span v-if="board"> · Actualizado a las {{ updated }}</span></p>
      </div>
      <button type="button" class="square" :disabled="busy" aria-label="Actualizar lista" @click="reload()">
        <i class="fa-solid fa-rotate" :class="{ 'fa-spin': loading }" aria-hidden="true"></i>
      </button>
    </header>
    <div v-if="board" class="mode" :class="{ live: board.live }">
      <strong>{{ board.live ? 'Automático' : 'Modo manual' }}</strong>
      <span v-if="board.live">M1 de 08:30 a 09:30. El CRM puede aceptar el aviso antes de que WhatsApp confirme su entrega.</span>
      <span v-else>M1 de 08:30 a 09:30. Envía los avisos desde GoHighLevel y regístralos aquí.</span>
    </div>
    <TrackingSetup v-if="board?.canManage" :key="board.date" :board="board"
      :disabled="loading || saving || !!decision" :stale="!!failure" @busy="configuring = $event" @refresh="reload()" />
    <div class="toolbar">
      <div class="days" role="group" aria-label="Fecha de entrega">
        <button type="button" class="square" aria-label="Día anterior" :disabled="busy || !date" @click="reload(nextDate(date, -1))">
          <i class="fa-solid fa-angle-left" aria-hidden="true"></i>
        </button>
        <CustomDatePicker :model-value="date" :disabled="busy" @update:model-value="reload($event)" />
        <button type="button" class="square" aria-label="Día siguiente" :disabled="busy || !date" @click="reload(nextDate(date, 1))">
          <i class="fa-solid fa-angle-right" aria-hidden="true"></i>
        </button>
      </div>
      <label class="search">
        <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
        <input v-model="search" type="search" aria-label="Buscar cliente, teléfono, pedido o asesor"
          placeholder="Cliente, teléfono, pedido o asesor" />
      </label>
    </div>
    <div v-if="board && date !== board.today" class="other-day">
      <span>Ves otra fecha de entrega.</span>
      <button type="button" :disabled="busy" @click="reload('')">Volver a hoy</button>
    </div>
    <TrackingDashboard v-if="board" :board="board" />
    <div v-if="board" class="filters" role="group" aria-label="Filtrar pedidos">
      <button v-for="tab in tabs" :key="tab.key" type="button" :aria-pressed="selected === tab.key" @click="selected = tab.key">
        {{ tab.label }} <b>{{ tab.count }}</b>
      </button>
    </div>
    <div v-if="failure" class="error" role="alert">
      <span>{{ failure }}</span>
      <button type="button" :disabled="busy" @click="reload()">Actualizar</button>
    </div>
    <div v-if="loading && !board" class="list" role="status" aria-label="Consultando pedidos">
      <div v-for="n in 4" :key="n" class="skeleton" aria-hidden="true">
        <div></div><div></div><div></div>
      </div>
    </div>
    <section v-else-if="board && !visible.length" class="empty">
      <i class="fa-solid fa-clipboard-list" aria-hidden="true"></i>
      <h2>{{ rows.length ? 'Sin coincidencias' : 'Sin pedidos para esta fecha' }}</h2>
      <button v-if="rows.length" type="button" @click="search = ''; selected = 'all'">Quitar filtros</button>
      <p v-else>Prueba con otro día o actualiza la lista.</p>
    </section>
    <template v-else-if="board">
      <p role="status" class="total">{{ Math.min(limit, visible.length) }} de {{ visible.length }} pedidos · Por hora de entrega</p>
      <div class="list">
        <TrackingOrder v-for="row in visible.slice(0, limit)" :key="row.id" :row="row" :disabled="busy || !!failure"
          @action="decision = { row, action: $event }" />
      </div>
      <button v-if="limit < visible.length" type="button" class="more" @click="limit += 30">
        Ver más pedidos ({{ visible.length - limit }})
      </button>
    </template>
    <TrackingConfirm v-if="decision && board" v-bind="decision" :live="board.live" :saving="saving"
      @cancel="decision = undefined" @confirm="confirmAction" />
  </main>
</template>

<style scoped lang="scss" src="./tracking.scss"></style>

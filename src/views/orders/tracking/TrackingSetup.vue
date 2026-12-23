<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import tracking from '@/services/orderTracking.service'
import { internalPhone, nextDate } from './tracking'
import type { Board, Stage } from './types'

const props = defineProps<{ board: Board; disabled: boolean; stale: boolean }>()
const emit = defineEmits<{ refresh: []; busy: [value: boolean] }>()

const stages: { key: Stage; label: string; template: string }[] = [
  { key: 'production', label: 'Producción', template: 'pedido_hoy_produccion' },
  { key: 'pickup', label: 'Retiro', template: 'pedido_listo_retiro' },
  { key: 'route', label: 'En camino', template: 'pedido_en_camino' },
  { key: 'thanks', label: 'Gracias', template: 'pedido_agradecimiento' }
]

const phone = ref('')
const password = ref<HTMLInputElement>()
const confirmed = ref(false)
const pending = ref<Stage | 'enable' | 'disable'>()
const feedback = ref('')
const failed = ref(false)
const lastStage = ref<Stage>()
const dateLabel = computed(() => props.board.date.split('-').reverse().join('/'))
const canActivate = computed(() => {
  const { date, today } = props.board
  return date === today || date === nextDate(today, 1)
})

function reset() {
  if (password.value) password.value.value = ''
  confirmed.value = false
}
watch(() => [props.board.tested, props.board.enabled, props.board.configured] as const,
  (current, last) => { if (current.some((v, i) => v !== last[i])) reset() })

function onToggle(event: Event) {
  if (!(event.target as HTMLDetailsElement).open) {
    reset()
    phone.value = ''
    feedback.value = ''
  }
}

async function submit(operation: 'test' | 'enable' | 'disable', stage?: Stage) {
  if (!props.board.canManage || pending.value || props.disabled) return
  const { date, tested, configured, enabled } = props.board
  if (operation === 'disable' && !enabled) return
  if (operation !== 'disable' && (!configured || enabled || props.stale || !canActivate.value)) return
  if (operation === 'enable' && !(confirmed.value && tested && canActivate.value)) return
  lastStage.value = stage
  const number = internalPhone(phone.value)
  if (operation === 'test' && (!stage || !number)) {
    failed.value = true
    feedback.value = 'Ingresa un celular ecuatoriano válido para la prueba.'
    return
  }
  if (operation !== 'disable' && (!password.value || !password.value.reportValidity())) return

  pending.value = operation === 'test' ? stage : operation
  emit('busy', true)
  feedback.value = ''
  failed.value = false
  try {
    // La clave solo se conserva durante la solicitud y nunca se copia al estado reactivo.
    const request = operation === 'disable'
      ? tracking.setup({ date, operation })
      : operation === 'enable'
        ? tracking.setup({ date, operation, confirmed: true, password: password.value!.value })
        : tracking.setup({ date, operation, stage: stage!, phone: number, password: password.value!.value })
    reset()
    feedback.value = (await request).message
  } catch (error) {
    failed.value = true
    const message = (error as { response?: { data?: { message?: string } } })?.response?.data?.message
    feedback.value = message || 'Resultado sin confirmar. Verifica el estado en el CRM antes de repetir la operación.'
  } finally {
    reset()
    pending.value = undefined
    emit('busy', false)
    emit('refresh')
  }
}
</script>

<template>
  <details v-if="board.canManage" class="setup" @toggle="onToggle">
    <summary>Configuración de WhatsApp · {{ dateLabel }}</summary>
    <div class="settings" data-hj-suppress>
      <p v-if="board.connection">{{ board.connection }}</p>
      <template v-if="!board.configured">
        <p>
          Abre <a href="https://crm.bakano.ec/" target="_blank" rel="noopener noreferrer">el CRM de Nicole</a>
          y busca <b>pedido_</b> en Automatizaciones › Flujos de trabajo.
          Verifica que cada flujo esté publicado, sin disparadores, con reingreso y una sola acción de WhatsApp.
        </p>
        <ul>
          <li v-for="s in stages" :key="s.key">{{ s.template }}</li>
        </ul>
      </template>
      <p v-if="board.enabled && !board.live">Desactiva los envíos antes de volver a probar y activar la configuración.</p>
      <button v-if="board.enabled" type="button" class="stop" :disabled="!!pending || disabled" @click="submit('disable')">
        {{ pending === 'disable' ? 'Desactivando…' : 'Desactivar envíos del ' + dateLabel }}
      </button>
      <p v-else-if="board.configured && !canActivate">Selecciona hoy o mañana para probar o activar los envíos.</p>
      <template v-else-if="board.configured">
        <p>Prueba las cuatro plantillas con un celular interno registrado en el CRM de Nicole.
          Cada prueba envía un mensaje real. Comprueba la recepción en el teléfono antes de activar.</p>
        <div class="fields">
          <label>Celular interno
            <input v-model="phone" type="tel" autocomplete="off" placeholder="09… o +593…" maxlength="24"
              :disabled="!!pending" />
          </label>
          <label>Contraseña de la app interna
            <input ref="password" type="password" autocomplete="off" required placeholder="Una vez por acción"
              :disabled="!!pending" />
          </label>
        </div>
        <div class="tests">
          <div v-for="s in stages" :key="s.key">
            <strong>{{ s.label }}</strong>
            <span>{{ s.template }}</span>
            <b v-if="board.tests?.includes(s.key)">Aceptada por el CRM</b>
            <button type="button" :disabled="disabled || stale || !!pending" @click="submit('test', s.key)">
              <template v-if="pending === s.key">Procesando…</template>
              <template v-else>{{ board.tests?.includes(s.key) ? 'Repetir' : 'Enviar' }} prueba · {{ s.label }}</template>
            </button>
            <p v-if="feedback && lastStage === s.key" :role="failed ? 'alert' : 'status'" :class="{ failed }">{{ feedback }}</p>
          </div>
        </div>
        <template v-if="board.tested">
          <label class="approval">
            <input v-model="confirmed" type="checkbox" :disabled="!!pending || disabled || stale" />
            Recibí y verifiqué los cuatro mensajes. Autorizo el envío automático a los clientes con pedidos
            para el {{ dateLabel }}.
          </label>
          <button type="button" class="primary" :disabled="!confirmed || !!pending || disabled || stale" @click="submit('enable')">
            {{ pending === 'enable' ? 'Activando…' : 'Activar envíos a clientes del ' + dateLabel }}
          </button>
        </template>
        <p v-else>La activación estará disponible cuando el CRM acepte las cuatro pruebas.</p>
      </template>
      <p v-if="feedback && (!lastStage || !board.configured || board.enabled)" :role="failed ? 'alert' : 'status'" :class="{ failed }">{{ feedback }}</p>
    </div>
  </details>
</template>

<style scoped lang="scss">
.setup {
  color: var(--ink);
  background: white;
  border-radius: 12px;
  border: 1px solid var(--line);
  overflow-wrap: anywhere;
  font-size: .9rem;
}
summary { padding: 12px 14px; min-height: 44px; font-weight: 600; color: $NICOLE-PURPLE; cursor: pointer; }
.settings, .tests > div, label { display: flex; flex-direction: column; gap: 8px; }
.settings { padding: 4px 14px 16px; gap: 14px; }
p, ul { margin: 0; }
a { color: $NICOLE-PURPLE; }
.fields, .tests { display: flex; flex-wrap: wrap; gap: 10px; }
.fields label { flex: 1 1 260px; font-weight: 600; min-width: 0; }
.fields input { width: 100%; min-height: 44px; font-weight: 400; font-size: 1rem; }
.tests > div {
  flex: 1 1 200px;
  min-width: 0;
  background: #f8f6f9;
  padding: 10px;
  border-radius: 10px;
  gap: 4px;
  span { color: var(--sub); font-size: .82rem; margin-bottom: 6px; }
  b { color: #125c42; font-size: .82rem; margin-bottom: 6px; }
}
.approval { flex-direction: row; cursor: pointer; align-items: center; min-height: 44px; }
button {
  border: 1px solid #ccafc8;
  background: white;
  color: $NICOLE-PURPLE;
  font: inherit;
  font-weight: 600;
  margin-top: auto;
  min-height: 44px;
  padding: 8px;
  border-radius: 10px;
  cursor: pointer;
  &:disabled { opacity: .6; cursor: not-allowed; }
  &:not(:disabled):hover { filter: brightness(.94); }
  &.primary { background: $NICOLE-PURPLE; color: white; }
  &.stop { color: #a32d22; border-color: #b93b30; }
}
p[role] {
  font-weight: 600;
  color: #145b42;
  &.failed { color: #a32d22; }
}
</style>

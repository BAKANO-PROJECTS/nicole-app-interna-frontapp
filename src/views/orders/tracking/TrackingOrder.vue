<script setup lang="ts">
import { computed } from 'vue'
import type { Action, TrackingRow } from './types'
import { deliveryText, isDelivered, labels, localTime, productionLabel, statusText, templates } from './tracking'

const props = defineProps<{ row: TrackingRow; disabled: boolean }>()
defineEmits<{ action: [value: Action] }>()

const notices = computed(() => {
  const names = templates(props.row)
  return [
    { label: 'M1 · Producción', mark: props.row.m1, name: names.manual1 },
    { label: props.row.type === 'retiro' ? 'M2 · Listo' : 'M2 · En camino', mark: props.row.m2, name: names.manual2 },
    { label: 'Gracias', mark: props.row.thanks, name: names.manual3 }
  ]
})

const explanations = computed(() => {
  const reasons = new Set(props.row.alerts)
  return notices.value.filter(({ mark }) => {
    if (!mark.detail || reasons.has(mark.detail)) return false
    reasons.add(mark.detail)
    return true
  })
})

const stage = computed(() => {
  if (props.row.deliveredAt) return 'Pedido entregado ' + localTime(props.row.deliveredAt)
  if (isDelivered(props.row)) return 'Pedido entregado sin hora'
  if (props.row.readyAt) {
    const text = props.row.type === 'retiro' ? 'Listo ' : 'En camino '
    return text + localTime(props.row.readyAt)
  }
  return 'Por entregar'
})
</script>

<template>
  <article :aria-label="row.name + ' · ' + row.code">
    <div class="body">
      <div class="contact">
        <div class="time">
          <strong>{{ row.time || 'Sin hora' }}</strong>
          <span>{{ row.type === 'retiro' ? 'Retiro' : 'Delivery' }}{{ row.branch ? ' · ' + row.branch : '' }}</span>
          <span v-if="row.paused" class="attention">En pausa</span>
        </div>
        <h2>{{ row.name || 'Sin nombre' }}</h2>
        <p>{{ row.phone || 'Sin teléfono' }} · {{ row.code }}</p>
        <p v-if="row.recipient && row.recipient !== row.name">Recibe {{ row.recipient }}</p>
      </div>

      <div class="notices">
        <div v-for="{label, mark, name} in notices" :key="name" class="notice" :class="mark.delivery || mark.state">
          <span>{{ label }}</span>
          <strong>{{ mark.delivery ? deliveryText[mark.delivery] : statusText[mark.state] }}</strong>
          <span v-if="mark.deliveryAt">Act. {{ localTime(mark.deliveryAt) }}</span>
          <span v-else-if="mark.at">Registro {{ localTime(mark.at) }}</span>
          <span v-else-if="name === 'pedido_agradecimiento' && row.thanksDue">Desde {{ localTime(row.thanksDue) }}</span>
        </div>
      </div>

      <div class="stage">
        <strong :class="{ complete: isDelivered(row) }">{{ stage }}</strong>
        <span v-if="row.balance > 0" class="attention">Cobrar ${{ row.balance.toFixed(2) }}</span>
        <span>{{ row.responsible ? 'Asesoría · ' + row.responsible : 'Sin asesor' }}</span>
      </div>
    </div>

    <div v-if="row.alerts.length" class="alerts">
      <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
      {{ row.alerts.join(' · ') }}
    </div>
    <p v-for="item of explanations" :key="item.name" class="detail">
      <b>{{ item.label }}</b> · {{ item.mark.detail }}
    </p>

    <div class="footer">
      <details>
        <summary>Ver registro</summary>
        <p>Producción · {{ productionLabel[row.production] || 'Por verificar' }}</p>
        <p v-for="item in notices" :key="item.name">
          <b>{{ item.name }}</b> · {{ statusText[item.mark.state] }}
          {{ localTime(item.mark.at) }} {{ item.mark.by }}
          <span v-if="item.mark.delivery"> · WhatsApp · {{ deliveryText[item.mark.delivery] }}</span>
          <span v-if="item.mark.deliveryAt"> · Actualizado {{ localTime(item.mark.deliveryAt) }}</span>
          <span v-if="item.mark.detail"> · {{ item.mark.detail }}</span>
        </p>
        <p v-if="row.readyAt">{{ row.type === 'retiro' ? 'Listo en tienda' : 'Salida' }} · {{ localTime(row.readyAt) }}</p>
        <p v-if="row.deliveredAt">Entrega · {{ localTime(row.deliveredAt) }}</p>
      </details>
      <div v-if="row.actions.length" class="actions">
        <button v-for="a in row.actions" :key="a" type="button" :disabled="disabled"
          :class="{ primary: ['ready', 'depart', 'delivered'].includes(a), quiet: ['pause', 'resume'].includes(a) }"
          @click="$emit('action', a)">
          {{ labels[a] }}
        </button>
      </div>
    </div>
  </article>
</template>

<style lang="scss" scoped>
article {
  background: white;
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 15px;
  overflow-wrap: anywhere;
  font-size: .87rem;
  line-height: 1.45;
  color: var(--sub);
  font-variant-numeric: tabular-nums;
}

.body, .contact, .time, .notices, .notice, .stage, .footer, .actions {
  display: flex;
  min-width: 0;
}

.body, .contact, .notice, .footer { flex-direction: column; }
.body { gap: 12px; }
.time, .stage, .actions { flex-wrap: wrap; align-items: center; gap: 5px 10px; }
.time strong { font-size: 1.08rem; color: $NICOLE-PURPLE; }
h2 { margin: 4px 0 0; color: var(--ink); font-size: 1.05rem; }
p { margin: 0; }

.notices { gap: 8px; }
.notice {
  flex: 1;
  font-size: .78rem;
  gap: 3px;
  border-top: 3px solid #dcd7e1;
  padding-top: 6px;

  &.delivered, &.read { border-color: #248167; strong { color: #116047; } }
  &.sent { border-color: #316eb6; strong { color: #215896; } }
  &.failed, &.error, &.blocked, &.unknown { border-color: #c06331; strong { color: #9e3e1a; } }
  &.accepted, &.manual, &.processing, &.queued { border-color: $NICOLE-PURPLE; }
}

.stage strong { color: var(--ink); }
.stage .complete { color: #116047; }
.attention { font-weight: 700; color: #994419; }
.alerts {
  margin-top: 10px;
  padding: 8px 11px;
  color: #854012;
  border-radius: 8px;
  background: #fff3e7;
  i { margin-right: 5px; }
}
.detail { margin-top: 5px; }
.footer { margin-top: 10px; border-top: 1px solid var(--line); padding-top: 5px; }
summary {
  cursor: pointer;
  font-weight: 600;
  line-height: 44px;
  width: fit-content;
  color: $NICOLE-PURPLE;
}
details[open] { padding-bottom: 8px; }
details p { font-size: .82rem; }
.actions { gap: 6px; }
button {
  cursor: pointer;
  min-height: 44px;
  padding: 6px 12px;
  border-radius: 9px;
  background: #f8f0f6;
  color: $NICOLE-PURPLE;
  border: 1px solid transparent;
  font: inherit;
  font-weight: 600;
  flex: 1 1 auto;
  &.primary { background: $NICOLE-PURPLE; color: white; }
  &.quiet { color: var(--sub); border-color: var(--line); background: white; }
  &:disabled { opacity: .6; cursor: wait; }
  &:hover:not(:disabled) { filter: brightness(.94); }
}
@media (min-width: 800px) {
  article { border-radius: 0; border-width: 0 0 1px; padding: 18px 20px 10px; }
  .body { flex-direction: row; align-items: flex-start; gap: 20px; }
  .contact { flex: 3; }
  .notices { flex: 5; }
  .stage { flex: 1.7; align-items: flex-start; flex-direction: column; }
  .footer { flex-direction: row; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; border: 0; gap: 4px; }
  .actions { flex: 1 1 auto; justify-content: end; }
  button { flex: 0 1 auto; }
  article:hover { background: #fffcfe; }
}
</style>

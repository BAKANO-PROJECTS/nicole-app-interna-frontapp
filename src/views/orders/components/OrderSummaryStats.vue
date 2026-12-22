<script setup lang="ts">
import { computed } from 'vue'
import { DATE_PENDING_LABEL, isAwaitingClient } from '@/utils/clientLink'
import { deliveryAmount, deliverySchedule } from '@/utils/orderDelivery'

const props = defineProps<{ order: Record<string, any> }>()
const isDelivery = computed(() => props.order.deliveryType === 'delivery')
const pending = computed(() => isAwaitingClient(props.order))
const amount = computed(() => deliveryAmount(props.order, pending.value))
const displayDate = computed(() =>
  deliverySchedule(props.order) || (pending.value ? DATE_PENDING_LABEL : 'Sin registrar')
)
const registered = computed(() => {
  if (!props.order.createdAt) return ''
  const date = new Date(props.order.createdAt)
  if (!Number.isFinite(date.getTime())) return ''
  return date.toLocaleString('es-EC', {
    timeZone: 'America/Guayaquil',
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  })
})
</script>

<template>
  <div class="main-stats">
    <div class="stat-card primary">
      <span class="label">Pedido</span>
      <span class="value">#{{ order._id.substr(-6).toUpperCase() }}</span>
    </div>
    <div class="stat-card">
      <span class="label">{{ isDelivery ? 'Fecha de entrega' : 'Fecha de retiro' }}</span>
      <span class="value">{{ displayDate }}</span>
    </div>
    <div v-if="isDelivery" class="stat-card">
      <span class="label">{{ pending ? 'Delivery estimado' : 'Valor del delivery' }}</span>
      <span class="value">{{ amount || 'Sin registrar' }}</span>
    </div>
    <div v-if="registered" class="stat-card">
      <span class="label">Registrado</span>
      <span class="value">{{ registered }}</span>
    </div>
    <div class="stat-card">
      <span class="label">Facturación</span>
      <span class="badge" :class="order.invoiceStatus || 'NONE'">
        {{ order.invoiceStatus || 'No Requiere' }}
      </span>
    </div>
    <div class="stat-card">
      <span class="label">Responsable Original</span>
      <span class="value">{{ order.createdBy || order.responsible }}</span>
    </div>
    <div v-if="order.sellerName" class="stat-card">
      <span class="label">Vendedor (comisión)</span>
      <span class="value">{{ order.sellerName }}</span>
    </div>
    <div v-if="order.updatedBy && order.updatedBy !== (order.createdBy || order.responsible)" class="stat-card highlight">
      <span class="label">Última Edición</span>
      <span class="value">{{ order.updatedBy }}</span>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.main-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.stat-card {
  flex: 0 0 calc((100% - 0.75rem) / 2);
  min-width: 0;
  box-sizing: border-box;
  overflow-wrap: anywhere;

  @media (min-width: 768px) {
    flex-basis: calc((100% - 2.25rem) / 4);
  }

  background: white;
  padding: 1rem;
  border-radius: 12px;
  border: 1px solid $border-light;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.02);

  &.primary {
    border-left: 4px solid $NICOLE-PURPLE;
  }

  &.highlight {
    background: #f0f9ff;
    border-color: #bae6fd;
    .label { color: #0369a1; }
    .value { color: #0c4a6e; }
  }

  .label {
    font-size: 0.65rem;
    color: #475569;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  .value {
    font-size: 0.95rem;
    font-weight: 700;
    color: $text-dark;
    font-family: $font-principal;
  }
}

.badge {
  padding: 0.25rem 0.6rem;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 800;
  text-transform: uppercase;
  width: fit-content;
  max-width: 100%;
  box-sizing: border-box;

  &.PENDING {
    background: #fff7ed;
    color: #c2410c;
  }

  &.PROCESSED {
    background: #f0fdf4;
    color: #15803d;
  }

  &.ERROR {
    background: #fef2f2;
    color: #b91c1c;
  }

  &.NONE {
    background: $gray-100;
    color: #64748b;
  }
}
</style>

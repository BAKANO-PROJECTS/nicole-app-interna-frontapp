<script setup lang="ts">
import { ref } from 'vue'
import OrderService from '@/services/order.service'
import { useToast } from '@/composables/useToast'

const props = defineProps<{
  inList?: boolean
  order: { _id: string; deliveryType: string; deliveryManaged?: boolean }
}>()
const emit = defineEmits<{ updated: [managed: boolean] }>()
const saving = ref(false)
const { success, error } = useToast()

async function toggle() {
  if (saving.value) return
  saving.value = true
  try {
    const { deliveryManaged } = await OrderService.setDeliveryManaged(
      props.order._id, !props.order.deliveryManaged
    )
    emit('updated', deliveryManaged)
    success(deliveryManaged ? 'Delivery gestionado' : 'Delivery pendiente de gestión')
  } catch (err: any) {
    error(err.data?.message || 'No se pudo guardar la gestión del delivery. Intenta de nuevo.')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <button
    v-if="order.deliveryType === 'delivery'"
    type="button"
    class="delivery-managed"
    :class="{ 'in-list': inList }"
    :aria-pressed="!!order.deliveryManaged"
    :aria-busy="saving"
    :disabled="saving"
    :title="order.deliveryManaged ? 'Volver a pendiente' : 'Marcar como gestionado'"
    @click.stop="toggle"
  >
    <template v-if="inList">
      <span v-if="saving">Guardando…</span>
      <template v-else-if="order.deliveryManaged">
        <i class="fa-solid fa-square-check" aria-hidden="true"></i>
        Delivery gestionado
        <span class="undo-label">Deshacer</span>
      </template>
      <template v-else>
        <i class="fa-regular fa-square" aria-hidden="true"></i>
        Ya gestioné el delivery
      </template>
    </template>
    <template v-else>
      <i class="fa-solid" :class="order.deliveryManaged ? 'fa-circle-check' : 'fa-clock'" aria-hidden="true"></i>
      {{ saving ? 'Guardando…' : order.deliveryManaged ? 'Delivery gestionado' : 'Marcar delivery gestionado' }}
      <i v-if="order.deliveryManaged && !saving" class="fa-solid fa-rotate-left undo" aria-hidden="true"></i>
    </template>
  </button>
</template>

<style lang="scss" scoped>
.delivery-managed {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  width: 100%;
  min-height: 44px;
  padding: 0.5rem;
  border-radius: 10px;
  border: 1px solid #e8b64d;
  background: #fff5d9;
  color: #814000;
  font: 700 0.875rem $font-principal;
  cursor: pointer;

  &[aria-pressed="true"] {
    background: #dcfce7;
    color: #11633c;
    border-color: #75cc99;
  }

  &.in-list {
    font: 700 0.9rem $font-interface;
    background: #ffdf95;
    border-color: #d8961c;
    color: #603300;

    i { font-size: 1.15rem; }
    &[aria-pressed="true"] {
      background: #11633c;
      color: white;
      border-color: #11633c;
    }
    .undo-label {
      font-size: 0.78rem;
      font-weight: 500;
      text-decoration: underline;
      text-underline-offset: 2px;
    }
  }

  &:hover { border-color: currentColor; }
  &:focus-visible { outline: 3px solid $NICOLE-PURPLE; outline-offset: 2px; }
  &:disabled { cursor: wait; }
  .undo { font-size: 0.75rem; }
}
</style>

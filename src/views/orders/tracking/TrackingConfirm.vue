<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { labels, promptText } from './tracking'
import type { Action, TrackingRow } from './types'

defineProps<{ row: TrackingRow; action: Action; live: boolean; saving: boolean }>()
defineEmits<{ cancel: []; confirm: [] }>()

const dialog = ref<HTMLDialogElement>()
onMounted(() => dialog.value?.showModal())
</script>

<template>
  <dialog ref="dialog" aria-labelledby="confirm-title" aria-describedby="confirm-description"
    @cancel.prevent="!saving && $emit('cancel')">
    <h2 id="confirm-title">{{ labels[action] }}</h2>
    <strong>{{ row.name }} · {{ row.code }}</strong>
    <p>{{ row.phone || 'Sin teléfono' }} · {{ row.time }} · {{ row.type }}</p>
    <p id="confirm-description">{{ promptText(row, action, live) }}</p>
    <p v-if="row.balance > 0 && ['ready', 'delivered', 'depart'].includes(action)" class="warning">
      Saldo de ${{ row.balance.toFixed(2) }}. Verifica el cobro con la tienda o el motorizado.
    </p>
    <footer>
      <button type="button" :disabled="saving" autofocus @click="$emit('cancel')">Cancelar</button>
      <button type="button" class="primary" :disabled="saving" @click="$emit('confirm')">
        {{ saving ? 'Guardando…' : 'Confirmar' }}
      </button>
    </footer>
  </dialog>
</template>

<style lang="scss" scoped>
dialog {
  margin: auto auto 0;
  border: none;
  color: var(--ink);
  border-radius: 20px 20px 0 0;
  padding: 22px;
  line-height: 1.45;
  width: 100%;
  max-width: 430px;
  overflow-wrap: anywhere;
  &::backdrop { background: rgba(29, 16, 32, .56); }
}
h2 { margin: 0 0 18px; font-size: 1.3rem; }
p { margin: 4px 0 16px; color: var(--sub); }
.warning { color: #97420e; }
footer { display: flex; gap: 10px; margin-top: 20px; }
button {
  flex: 1;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: white;
  min-height: 46px;
  cursor: pointer;
  font: inherit;
  font-weight: 600;
  color: var(--ink);
  &.primary { background: $NICOLE-PURPLE; color: white; }
  &:disabled { opacity: .6; cursor: wait; }
}
@media (min-width: 480px) {
  dialog { margin: auto; border-radius: 18px; }
}
</style>

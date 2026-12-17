<script setup lang="ts">
import type { DeliveryFilter } from '@/composables/useOrderFilters'

const filter = defineModel<DeliveryFilter>({ required: true })
const options = [
  { value: '', label: 'Todos los pedidos', icon: 'fa-list' },
  { value: 'all', label: 'Solo delivery', icon: 'fa-truck-fast' },
  { value: 'false', label: 'Por gestionar', icon: 'fa-clock' },
  { value: 'true', label: 'Gestionados', icon: 'fa-circle-check' }
] as const
</script>

<template>
  <div class="delivery-filters" role="group" aria-label="Gestión de delivery">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      :aria-pressed="filter === option.value"
      :data-state="option.value"
      @click="filter = option.value"
    >
      <i class="fa-solid" :class="option.icon" aria-hidden="true"></i>
      {{ option.label }}
    </button>
  </div>
</template>

<style lang="scss" scoped>
.delivery-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;

  button {
    --tone: #{$NICOLE-PURPLE};
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    flex: 1 1 calc(50% - 4px);
    min-height: 44px;
    padding: 0.5rem 0.25rem;
    font: 700 0.82rem $font-principal;
    border: 1px solid #ded7e2;
    border-radius: 10px;
    background: white;
    color: var(--tone);
    cursor: pointer;

    &[data-state="false"] { --tone: #884400; }
    &[data-state="true"] { --tone: #11633c; }
    &:hover { border-color: var(--tone); }
    &:focus-visible { outline: 3px solid var(--tone); outline-offset: 2px; }
    &[aria-pressed="true"] {
      background: var(--tone);
      border-color: var(--tone);
      color: white;
    }

    @media (min-width: 700px) {
      flex: 0 1 auto;
      padding-inline: 1rem;
    }
  }
}
</style>

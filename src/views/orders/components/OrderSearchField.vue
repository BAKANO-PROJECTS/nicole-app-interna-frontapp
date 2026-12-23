<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ label: string; placeholder: string }>()
const emit = defineEmits<{ submit: [] }>()
const searchQuery = defineModel<string>({ required: true })
const searchInput = ref<HTMLInputElement>()

function clearSearch() {
  searchQuery.value = ''
  searchInput.value?.focus()
}
</script>

<template>
  <div class="order-search" role="search" :aria-label="label">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <circle cx="10" cy="10" r="7" />
      <path d="m15 15 6 6" stroke-linecap="round" />
    </svg>
    <input
      ref="searchInput"
      v-model="searchQuery"
      type="search"
      enterkeyhint="search"
      autocomplete="off"
      :aria-label="label"
      title="Busca por nombre, teléfono, RUC o correo"
      :placeholder="placeholder"
      @keydown.enter.prevent="emit('submit')"
      @keydown.esc.prevent="clearSearch"
    />
    <button v-if="searchQuery" type="button" aria-label="Limpiar búsqueda" @click="clearSearch">
      <span aria-hidden="true">×</span>
    </button>
  </div>
</template>

<style lang="scss" scoped>
.order-search {
  display: flex;
  align-items: center;
  min-width: 0;
  box-sizing: border-box;
  min-height: 44px;
  padding-left: 0.75rem;
  gap: 0.5rem;
  border: 1px solid #cfc3d2;
  border-radius: 10px;
  background: white;
  color: $NICOLE-PURPLE;

  &:focus-within {
    border-color: $NICOLE-PURPLE;
    box-shadow: 0 0 0 3px rgba($NICOLE-PURPLE, 0.12);
  }

  input {
    flex: 1;
    min-width: 0;
    height: 42px;
    padding: 0;
    border: none;
    outline: none;
    background: transparent;
    color: #1e293b;
    font: inherit;
    font-size: 1rem;
    &:focus { box-shadow: none; }
    &::placeholder { color: #645c6a; }
    &::-webkit-search-cancel-button { display: none; }
  }

  button {
    width: 44px;
    height: 42px;
    border: none;
    border-radius: 9px;
    background: transparent;
    color: inherit;
    cursor: pointer;
    font-size: 1.45rem;
    &:hover, &:focus-visible { background: rgba($NICOLE-PURPLE, 0.1); }
  }
}
</style>

<script setup lang="ts">
import { ref, useId } from 'vue'

const id = useId()
const input = ref<HTMLInputElement>()

// Leer solo al confirmar. El correo de facturación y el de quien recibe pueden ser de terceros.
function readEmail() {
  if (!input.value?.reportValidity()) return null
  return input.value.value.trim().toLowerCase() || undefined
}
function clearEmail() {
  if (input.value) input.value.value = ''
}
defineExpose({ readEmail, clearEmail })
</script>

<template>
  <div class="wheel-contact">
    <label :for="id">Correo del comprador para la ruleta <span>(opcional)</span></label>
    <input
      :id="id" ref="input" type="email" autocomplete="off" inputmode="email" autocapitalize="none"
      :spellcheck="false" :maxlength="200" placeholder="cliente@correo.com" pattern=".+@.+[.].+"
      :aria-describedby="id + '-hint'"
    />
    <small :id="id + '-hint'">Al completar el pago, enviaremos un giro a este correo. Si lo dejas vacío, no se enviará la invitación.</small>
  </div>
</template>

<style scoped lang="scss">
.wheel-contact {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  margin: 1rem 0;
  background: white;
  padding: 0.9rem;
  border: 1px solid $border-light;
  border-radius: 12px;
  font-size: 0.9rem;
  color: $text-dark;
  label { font-weight: 600; }
  span { font-weight: 400; }
  input {
    box-sizing: border-box;
    width: 100%;
    min-height: 44px;
    padding: 0.6rem;
    border-radius: 8px;
    border: 1px solid #84718c;
    color: inherit;
    font-size: 1rem;
    &:focus-visible { outline: 2px solid $NICOLE-PURPLE; outline-offset: 2px; }
  }
  small { color: #594961; font-size: 0.82rem; line-height: 1.4; }
}
</style>

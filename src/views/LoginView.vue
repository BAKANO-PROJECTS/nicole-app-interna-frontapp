<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { takeExpiredOrder } from '@/composables/useSessionExpired'
import LoginBrandPanel from '@/components/login/LoginBrandPanel.vue'
import LoginCredentialsForm from '@/components/login/LoginCredentialsForm.vue'
import LoginForgotForm from '@/components/login/LoginForgotForm.vue'

const expired = useRoute().query.sesion === 'vencida'
const resumeOrder = expired ? takeExpiredOrder() : undefined
const showForgot = ref(false)
const forgotEmail = ref('')

const openForgot = (email: string) => {
  forgotEmail.value = email
  showForgot.value = true
}
</script>

<template>
  <div class="login-page" :class="{ expired }">
    <LoginBrandPanel v-if="!expired" />

    <main class="form-panel">
      <div class="form-box">
        <span v-if="expired" class="brand-logo" role="img" aria-label="Nicole Pastry Arts"></span>
        <div v-else class="mobile-brand">
          <span class="brand-dot"></span>
          <span>Nicole <em>Pastry Arts</em></span>
        </div>

        <header class="form-head">
          <h1 v-if="showForgot">Recuperar acceso</h1>
          <template v-else-if="expired">
            <h1>Tu sesión venció</h1>
            <p>{{ resumeOrder ? 'Inicia sesión con tu cuenta para volver al pedido.' : 'Inicia sesión de nuevo para continuar.' }}</p>
          </template>
          <template v-else>
            <h1>Bienvenida de nuevo</h1>
            <p>Entra con tu correo del equipo para continuar.</p>
          </template>
        </header>

        <LoginForgotForm
          v-if="showForgot"
          :initial-email="forgotEmail"
          @back="showForgot = false"
        />
        <LoginCredentialsForm v-else :resume-order="resumeOrder" @forgot="openForgot" />
      </div>
    </main>
  </div>
</template>

<style lang="scss" scoped>
// Solo flex: una sola regla sirve para desktop, tablet y celular.
.login-page {
  display: flex;
  flex-wrap: wrap;
  min-height: 100vh;
  min-height: 100dvh;
  background: white;
}

.form-panel {
  flex: 1 1 420px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem 1.5rem;
  background: $background-cream;
}

.form-box {
  width: 100%;
  max-width: 390px;
  background: white;
  border: 1px solid rgba($NICOLE-PURPLE, 0.08);
  border-radius: 20px;
  padding: 2.25rem 2rem;
  box-shadow: 0 18px 45px rgba($NICOLE-PURPLE, 0.12);

  @media (max-width: 480px) { padding: 1.75rem 1.35rem; border-radius: 16px; }
}

.mobile-brand {
  display: none;
  align-items: center;
  gap: 0.55rem;
  margin-bottom: 1.5rem;
  font-size: 1rem;
  font-weight: 800;
  color: $NICOLE-PURPLE;

  em { font-style: normal; font-weight: 500; color: $text-light; }

  .brand-dot {
    width: 11px;
    height: 11px;
    border-radius: 50%;
    background: $NICOLE-PURPLE;
    box-shadow: 0 0 0 5px rgba($NICOLE-PURPLE, 0.12);
    flex-shrink: 0;
  }

  @media (max-width: 860px) { display: flex; }
}

.form-head {
  margin-bottom: 1.6rem;

  h1 {
    margin: 0 0 0.35rem;
    font-family: $font-principal;
    font-size: 1.6rem;
    font-weight: 700;
    color: #0f172a;
  }

  p { margin: 0; font-size: 0.89rem; color: $text-light; }
}

.expired {
  background: radial-gradient(ellipse at top, #fffaf4, $NICOLE-CREAM 72%);
  font-family: $font-interface;

  .form-panel {
    box-sizing: border-box;
    min-width: 0;
    padding: 1rem;
    background: transparent;
  }

  .form-box {
    box-sizing: border-box;
    max-width: 26rem;
    padding: clamp(1.35rem, 6vw, 2.25rem);
    border-radius: 1.4rem;
    box-shadow: 0 16px 52px rgba($purple-dark, 0.09), 0 2px 6px rgba($purple-dark, 0.03);
  }

  .brand-logo {
    display: block;
    margin: 0 auto 1.5rem;
    width: 6rem;
    height: 6rem;
    background: $NICOLE-PURPLE;
    mask: url('@/assets/logos/nicole-pastry-arts.svg') center / contain no-repeat;
  }

  .form-head {
    text-align: center;

    h1 {
      font-size: 1.75rem;
      color: $purple-dark;
    }

    p {
      max-width: 31ch;
      margin: 0 auto;
      color: $gray-700;
      font-size: 0.95rem;
      line-height: 1.45;
      text-wrap: balance;
    }
  }

  :deep(.field-label) {
    font-size: 0.88rem;
    letter-spacing: normal;
    text-transform: none;
  }

  :deep(.input-wrap input) {
    font-size: 1rem;
    background: $white;
    border-color: $gray-300;

    &::placeholder { color: $gray-600; }
    &:focus { border-color: $NICOLE-PURPLE; }
  }

  :deep(.eye-btn), :deep(.link-btn) {
    min-height: 44px;
    min-width: 44px;
  }

  :deep(.error-message) { color: #9e253b; }
  :deep(.eye-btn) { right: 1px; color: $gray-700; }
  :deep(.btn-primary) { background: $NICOLE-PURPLE; box-shadow: none; }
  :deep(.btn-primary:hover) { background: $purple-hover; }
  :deep(button:focus-visible) { outline: 2px solid $NICOLE-PURPLE; outline-offset: 2px; }

  @media (prefers-reduced-motion: reduce) {
    :deep(.shake-fade-enter-active), :deep(.btn-primary) { animation: none; transition: none; }
    :deep(.btn-primary:hover) { transform: none; }
  }
}
</style>

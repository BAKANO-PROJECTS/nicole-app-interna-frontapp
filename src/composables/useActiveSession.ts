import { onMounted, onUnmounted } from 'vue'
import AuthService from '@/services/auth.service'

const HOUR = 3600
const RETRY_SECONDS = 60
const nowSeconds = () => Math.floor(Date.now() / 1000)

// El navegador solo decide cuándo consultar. El servidor verifica la sesión y sus límites.
export function shouldRenew(token: string, now: number): boolean {
  try {
    const encoded = token.split('.')[1]
    if (!encoded) return false
    const json = atob(encoded.replace(/-/g, '+').replace(/_/g, '/'))
    const { iat, exp, sessionStart = iat } = JSON.parse(json)
    if (![iat, exp, sessionStart].every(Number.isSafeInteger)) return false
    return now >= iat + 6 * HOUR && now < exp && exp < sessionStart + 24 * HOUR
      && exp - iat === 12 * HOUR
  } catch {
    return false
  }
}

export function createRenewal(request: (token: string) => Promise<string>) {
  let busy = false
  let nextCheck = 0
  return async (now = nowSeconds()) => {
    if (busy || now < nextCheck) return
    const token = localStorage.getItem('access_token')
    if (!token) return
    nextCheck = now + RETRY_SECONDS
    if (!shouldRenew(token, now)) return

    busy = true
    try {
      const updated = await request(token)
      // Otra pestaña puede haber renovado, cerrado sesión o cambiado de cuenta.
      if (updated && localStorage.getItem('access_token') === token) {
        localStorage.setItem('access_token', updated)
      }
    } catch {
      // El interceptor gestiona SESSION_INVALID. Ante un fallo de red se reintenta con actividad.
    } finally {
      busy = false
    }
  }
}

export function useActiveSession() {
  const renew = createRenewal(token => AuthService.renewSession(token))
  const check = (event: Event) => {
    if (event.isTrusted && document.visibilityState === 'visible') void renew()
  }
  // El sondeo de avisos y las actualizaciones periódicas no cuentan como actividad.
  const events = ['pointerdown', 'keydown', 'wheel', 'visibilitychange']
  onMounted(() => {
    for (const event of events) document.addEventListener(event, check, { capture: true, passive: true })
  })
  onUnmounted(() => {
    for (const event of events) document.removeEventListener(event, check, true)
  })
}

import { clearSession, getUserInfo } from '@/composables/useLogout'
import type { User } from '@/types/user'

const orderKey = 'expired-session-order'
let redirecting = false

// Los 401 pueden llegar juntos o pertenecer a una sesión anterior de otra pestaña.
export function expireSession(authorization: unknown) {
  if (redirecting || window.location.pathname === '/login') return
  const token = localStorage.getItem('access_token')
  if (token && authorization !== `Bearer ${token}`) return

  redirecting = true
  const orderId = /^\/orders\/([a-f0-9]{24})\/?$/i.exec(window.location.pathname)?.[1]
  const userId = getUserInfo<User>()?._id
  clearSession()

  try {
    sessionStorage.removeItem(orderKey)
    if (orderId && userId) {
      sessionStorage.setItem(orderKey, JSON.stringify({ orderId, userId }))
    }
  } catch {
    // El cierre también funciona cuando el navegador restringe sessionStorage.
  }
  window.location.replace('/login?sesion=vencida')
}

// Solo se recupera el detalle de un pedido, nunca una URL arbitraria.
export function takeExpiredOrder(): { orderId: string; userId: string } | undefined {
  try {
    const raw = sessionStorage.getItem(orderKey)
    sessionStorage.removeItem(orderKey)
    if (!raw) return
    const { orderId, userId } = JSON.parse(raw)
    if (typeof userId === 'string' && typeof orderId === 'string' && /^[a-f0-9]{24}$/i.test(orderId)) {
      return { orderId, userId }
    }
  } catch {
    return
  }
}

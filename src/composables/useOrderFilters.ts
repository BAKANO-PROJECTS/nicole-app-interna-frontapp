import { ref, watch, computed, onScopeDispose } from 'vue'
import OrderService from '@/services/order.service'
import { getECTTodayString, getECTNow } from '@/utils/dateUtils'
import { useToast } from '@/composables/useToast'

export type FilterMode = 'today' | 'yesterday' | 'tomorrow' | 'all' | 'custom' | 'invoiceError' | 'unbilled' | 'returns' | 'webPending' | 'clientLinkPending'
export type DeliveryFilter = '' | 'all' | 'true' | 'false'
export type DateType = 'deliveryDate' | 'createdAt'
/** Marca del pedido (cuenta de Contífico). 'all' = Nicole y Sucrée juntas. */
export type BrandFilter = 'all' | 'nicole' | 'sucree'

export function useOrderFilters() {
  const { error: showError } = useToast()

  const orders = ref<any[]>([])
  const isLoading = ref(false)

  // Filter State
  const filterMode = ref<FilterMode>('today')
  const dateType = ref<DateType>('deliveryDate')
  const customDate = ref('')
  // Fin del rango de fechas; vacío = filtrar solo el día de customDate
  const customEndDate = ref('')
  // Los campos comparten una consulta: al escribir en uno se despeja el otro.
  const searchQuery = ref('')
  const scope = ref<'period' | 'global'>('period')
  const searchTerm = computed(() => searchQuery.value.trim())
  const searchField = (target: typeof scope.value) => computed({
    get: () => scope.value === target ? searchQuery.value : '',
    set: (text: string) => {
      scope.value = target
      searchQuery.value = text
    }
  })
  const periodSearch = searchField('period')
  const globalSearch = searchField('global')
  const ignoreDates = computed(() => !!globalSearch.value.trim())
  const deliveryFilter = ref<DeliveryFilter>('')
  const brand = ref<BrandFilter>('all')

  // Pedidos de la tienda online pendientes de gestionar (badge del filtro)
  const webPendingCount = ref(0)
  // Ventas con link que esperan que el cliente llene sus datos de entrega
  const clientLinkPendingCount = ref(0)

  const fetchClientLinkPendingCount = async () => {
    try {
      const data = await OrderService.getOrders({ clientLinkPending: 'true' })
      clientLinkPendingCount.value = Array.isArray(data) ? data.length : 0
    } catch {
      // silencioso: es sólo el contador del filtro
    }
  }

  const fetchWebPendingCount = async () => {
    try {
      const data = await OrderService.getOrders({ webPending: 'true' })
      webPendingCount.value = Array.isArray(data) ? data.length : 0
    } catch {
      // silencioso: es sólo el contador del filtro
    }
  }

  // Check if we are in a mode that supports specific date selection
  const showDatePicker = computed(() => {
    return filterMode.value === 'custom' || filterMode.value === 'invoiceError' || filterMode.value === 'unbilled' || filterMode.value === 'returns'
  })

  let requestId = 0
  let searchTimeout: ReturnType<typeof setTimeout> | undefined
  const loadOrders = async (refreshCounts: boolean) => {
    clearTimeout(searchTimeout)
    searchTimeout = undefined
    const current = ++requestId
    isLoading.value = true
    try {
      const filters: any = {
        dateType: dateType.value
      }
      // La marca se combina con cualquier período y con Entrega / Registro.
      if (brand.value !== 'all') filters.brand = brand.value

      if (deliveryFilter.value) filters.deliveryManaged = deliveryFilter.value

      if (searchTerm.value) filters.search = searchTerm.value

      const today = getECTNow()
      const todayStr = getECTTodayString()

      if (filterMode.value === 'webPending') {
        // Todos los pedidos web por gestionar, sin importar la fecha
        filters.webPending = 'true'
      } else if (filterMode.value === 'clientLinkPending') {
        // Ventas con link sin fecha todavía: el cliente no ha llenado sus datos
        filters.clientLinkPending = 'true'
      } else if (filterMode.value === 'invoiceError') {
        filters.invoiceStatus = 'ERROR'
        applyCustomRange(filters)
      } else if (filterMode.value === 'unbilled') {
        filters.invoiceStatus = 'UNBILLED'
        applyCustomRange(filters)
      } else if (filterMode.value === 'returns') {
        filters.dispatchStatus = 'RETURNED'
        applyCustomRange(filters)
      } else if (!ignoreDates.value) {
        if (filterMode.value === 'today') {
          filters.startDate = todayStr
          filters.endDate = todayStr
        } else if (filterMode.value === 'yesterday') {
          const target = new Date(today)
          target.setDate(target.getDate() - 1)
          filters.startDate = formatDate(target)
          filters.endDate = filters.startDate
        } else if (filterMode.value === 'tomorrow') {
          const target = new Date(today)
          target.setDate(target.getDate() + 1)
          filters.startDate = formatDate(target)
          filters.endDate = filters.startDate
        } else if (filterMode.value === 'custom' && customDate.value) {
          filters.startDate = customDate.value
          filters.endDate = customEndDate.value || customDate.value
        }
      }

      if (refreshCounts) {
        fetchWebPendingCount()
        fetchClientLinkPendingCount()
      }
      const data = await OrderService.getOrders(filters)
      if (current === requestId) orders.value = data
    } catch (error) {
      if (current !== requestId) return
      orders.value = []
      console.error('Error fetching orders:', error)
      showError('Error al cargar los pedidos')
    } finally {
      if (current === requestId) isLoading.value = false
    }
  }

  // Simple formatter YYYY-MM-DD
  const formatDate = (date: Date) => {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  }

  // Rango opcional en los modos de estado especial (fecha única si no hay fin)
  const applyCustomRange = (filters: any) => {
    if (!ignoreDates.value && customDate.value) {
      filters.startDate = customDate.value
      filters.endDate = customEndDate.value || customDate.value
    }
  }

  const fetchOrders = () => loadOrders(true)
  const submitSearch = () => {
    if (searchTimeout !== undefined) return loadOrders(false)
  }

  // Elegir una fecha acota la búsqueda actual sin perder el texto.
  watch([filterMode, customDate, customEndDate, dateType], () => {
    scope.value = 'period'
  }, { flush: 'sync' })

  watch([searchTerm, ignoreDates, filterMode, customDate, customEndDate, dateType, brand, deliveryFilter],
    ([term], [previousTerm]) => {
      if (term && term !== previousTerm) {
        // Ignorar respuestas anteriores incluso mientras se sigue escribiendo.
        ++requestId
        clearTimeout(searchTimeout)
        isLoading.value = true
        searchTimeout = setTimeout(submitSearch, 300)
        return
      }
      if (!term && !previousTerm && filterMode.value === 'custom' && !customDate.value) return
      loadOrders(term === previousTerm && !term)
    })

  onScopeDispose(() => {
    clearTimeout(searchTimeout)
    ++requestId
  })

  return {
    orders,
    isLoading,
    filterMode,
    dateType,
    customDate,
    customEndDate,
    searchTerm,
    periodSearch,
    globalSearch,
    submitSearch,
    brand,
    deliveryFilter,
    showDatePicker,
    fetchOrders,
    webPendingCount,
    fetchWebPendingCount,
    clientLinkPendingCount
  }
}

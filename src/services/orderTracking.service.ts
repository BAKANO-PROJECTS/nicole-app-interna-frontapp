import APIBase from './httpBase'
import type { Action, Board, Stage } from '@/views/orders/tracking/types'

type SetupRequest = { date: string } & (
  | { operation: 'test'; phone: string; password: string; stage: Stage }
  | { operation: 'enable'; password: string; confirmed: true }
  | { operation: 'disable' }
)

class OrderTrackingService extends APIBase {
  async setup(request: SetupRequest) {
    const result = await this.post<{ message: string }>('order-tracking/setup', request, undefined, {
      timeout: 40_000
    })
    return result.data
  }

  async list(date?: string): Promise<Board> {
    const response = await this.get<Board>('order-tracking', undefined, { params: { date } })
    return response.data
  }

  async record(id: string, date: string, action: Action): Promise<Board> {
    const response = await this.post<Board>(`order-tracking/${encodeURIComponent(id)}`, { date, action })
    return response.data
  }
}

export default new OrderTrackingService()

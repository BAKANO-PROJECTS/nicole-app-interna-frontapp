import APIBase from './httpBase'

export interface CorporateReply {
  _id: string
  company: string
  email: string
  subject: string
  body: string
  receivedAt: string
}

export function canViewProspects(user?: { role?: string; contificoSource?: string } | null) {
  return user?.contificoSource !== 'sucree' &&
    ['admin', 'superadmin', 'sales', 'SALES_MANAGER', 'SALES_REP'].includes(user?.role ?? '')
}

class CorporateProspectsService extends APIBase {
  async list(page: number, limit: number, q: string, signal: AbortSignal) {
    const response = await this.get<{ items: CorporateReply[]; total: number }>(
      'corporate-prospects',
      undefined,
      { params: { page, limit, q: q || undefined }, signal },
    )
    return response.data
  }
}

export default new CorporateProspectsService()

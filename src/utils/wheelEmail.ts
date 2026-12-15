interface BuyerOrder {
  contificoSource?: string
  webOrder?: { externalId?: string }
  clientLink?: { customerEmail?: string }
  wheelEmail?: string
  isGlobalCourtesy?: boolean
}

export function needsWheelEmail(order?: BuyerOrder) {
  return Boolean(order && order.contificoSource !== 'sucree' && !order.isGlobalCourtesy &&
    !order.webOrder?.externalId && !order.clientLink?.customerEmail?.trim() && !order.wheelEmail?.trim())
}

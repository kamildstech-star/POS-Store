import { formatPrice } from '#shared/catalog.mjs'
const statuses: Record<string, string> = {
  pending: 'Awaiting confirmation', confirmed: 'Confirmed', packed: 'Packed', dispatched: 'Dispatched',
  delivered: 'Delivered', failed_delivery: 'Delivery unsuccessful', returned: 'Returned to store', cancelled: 'Cancelled', expired: 'Expired',
}
export const orderStatusLabel = (status: string) => Object.hasOwn(statuses, status) ? statuses[status] : 'Status unavailable'
export const closedOrder = (status: string) => ['expired', 'cancelled', 'failed_delivery', 'returned'].includes(status)
export const orderMoney = (amount: number) => 'Rs. ' + formatPrice(amount)
const dateFormatter = new Intl.DateTimeFormat('en-PK', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Karachi' })
export const orderDate = (value: string) => dateFormatter.format(new Date(value)) + ' PKT'

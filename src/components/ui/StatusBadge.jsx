import { ORDER_STATUS_LABELS } from '@/constants'

export default function StatusBadge({ status }) {
  const label = ORDER_STATUS_LABELS[status] || status
  return <span className={`badge badge-${status}`}>{label}</span>
}

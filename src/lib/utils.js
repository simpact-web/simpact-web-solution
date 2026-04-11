// ═══════════════════════════════════════════════════════════
// SIMPACT ERP — Utilitaires partagés
// ═══════════════════════════════════════════════════════════

/**
 * Convertit un objet snake_case (DB) en camelCase (JS)
 * Élimine la duplication de mapping dans tout le projet
 */
const FIELD_MAP = {
  client_id: 'clientId',
  client_name: 'clientName',
  price_ht: 'priceHT',
  price_ttc: 'priceTTC',
  created_at: 'createdAt',
  updated_at: 'updatedAt',
  updated_by: 'updatedBy',
  min_alert: 'minAlert',
  stock_id: 'stockId',
  balance_after: 'balanceAfter',
  from_id: 'fromId',
  from_name: 'fromName',
  from_role: 'fromRole',
  to_id: 'toId',
  to_name: 'toName',
  to_role: 'toRole',
  logo_url: 'logoUrl',
  produits_autorises: 'produitsAutorises',
  commande_id: 'commandeId',
}

const REVERSE_MAP = Object.fromEntries(
  Object.entries(FIELD_MAP).map(([k, v]) => [v, k])
)

export function mapFromDB(row) {
  if (!row) return null
  const result = {}
  for (const [key, value] of Object.entries(row)) {
    result[FIELD_MAP[key] || key] = value
  }
  return result
}

export function mapToDB(obj) {
  if (!obj) return null
  const result = {}
  for (const [key, value] of Object.entries(obj)) {
    result[REVERSE_MAP[key] || key] = value
  }
  return result
}

/**
 * Formate un montant en Dinars Tunisiens
 */
export function formatDT(amount) {
  if (amount == null || isNaN(amount)) return '—'
  return new Intl.NumberFormat('fr-TN', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(amount) + ' DT'
}

/**
 * Formate une date relative (il y a 2h, hier, etc.)
 */
export function timeAgo(dateStr) {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return '—'
  const now = new Date()
  const diffMs = now - date
  // Handle future dates gracefully
  if (diffMs < 0) return 'À venir'
  const diffMin = Math.floor(diffMs / 60000)
  const diffH = Math.floor(diffMs / 3600000)
  const diffD = Math.floor(diffMs / 86400000)

  if (diffMin < 1) return "À l'instant"
  if (diffMin < 60) return `Il y a ${diffMin} min`
  if (diffH < 24) return `Il y a ${diffH}h`
  if (diffD < 7) return `Il y a ${diffD}j`
  return date.toLocaleDateString('fr-TN')
}

/**
 * Formate une date complète
 */
export function formatDate(dateStr) {
  if (!dateStr) return '—'
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('fr-TN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

/**
 * Formate date + heure
 */
export function formatDateTime(dateStr) {
  if (!dateStr) return '—'
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('fr-TN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Échappe le HTML pour éviter les injections XSS
 */
export function escapeHtml(str) {
  if (!str) return ''
  const div = document.createElement('div')
  div.textContent = str
  return div.innerHTML
}

/**
 * Génère un identifiant court unique
 */
export function shortId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

/**
 * Classe conditionnelle (mini clsx)
 */
export function cn(...classes) {
  return classes.filter(Boolean).join(' ')
}

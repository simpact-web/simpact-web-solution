// ═══════════════════════════════════════════════════════════
// SIMPACT ERP — Constantes centralisées
// Un seul endroit à modifier pour tout le projet
// ═══════════════════════════════════════════════════════════

/** Statuts de commande */
export const ORDER_STATUS = {
  RECEIVED: 'received',
  BAT: 'bat',
  PRODUCTION: 'production',
  DONE: 'done',
  CANCELLED: 'cancelled',
}

export const ORDER_STATUS_LABELS = {
  [ORDER_STATUS.RECEIVED]: 'Reçue',
  [ORDER_STATUS.BAT]: 'BAT en cours',
  [ORDER_STATUS.PRODUCTION]: 'En production',
  [ORDER_STATUS.DONE]: 'Terminée',
  [ORDER_STATUS.CANCELLED]: 'Annulée',
}

export const ORDER_STATUS_COLORS = {
  [ORDER_STATUS.RECEIVED]: '#4a9fd4',
  [ORDER_STATUS.BAT]: '#e8a030',
  [ORDER_STATUS.PRODUCTION]: '#c9a84c',
  [ORDER_STATUS.DONE]: '#3dba78',
  [ORDER_STATUS.CANCELLED]: '#e05050',
}

/** Rôles utilisateur */
export const ROLES = {
  SUPERADMIN: 'superadmin',
  TEAM: 'team',
  CLIENT: 'client',
}

export const ROLE_LABELS = {
  [ROLES.SUPERADMIN]: 'Super Admin',
  [ROLES.TEAM]: 'Équipe',
  [ROLES.CLIENT]: 'Client',
}

/** Types de produits */
export const PRODUCTS = {
  CDV: 'cdv',
  FLY: 'fly',
  BRO: 'bro',
  AFF: 'aff',
  DEP: 'dep',
  LIV: 'liv',
  OFF: 'off',
  ENT: 'ent',
}

export const PRODUCT_LABELS = {
  [PRODUCTS.CDV]: 'Cartes de visite',
  [PRODUCTS.FLY]: 'Flyers',
  [PRODUCTS.BRO]: 'Brochures',
  [PRODUCTS.AFF]: 'Affiches',
  [PRODUCTS.DEP]: 'Dépliants',
  [PRODUCTS.LIV]: 'Livres',
  [PRODUCTS.OFF]: 'Offset',
  [PRODUCTS.ENT]: 'En-têtes',
}

/** Secteurs clients */
export const SECTORS = {
  BANQUE: 'Banque',
  ASSURANCE: 'Assurance',
  INDUSTRIE: 'Industrie',
  SERVICES: 'Services',
  COMMERCE: 'Commerce',
  AUTRE: 'Autre',
}

/** Mouvements de stock */
export const STOCK_MOVEMENT = {
  IN: 'in',
  OUT: 'out',
}

/** Constantes de temps (ms) */
export const TIME = {
  ONE_DAY_MS: 86_400_000,
  THIRTY_DAYS_MS: 30 * 86_400_000,
}

/** Taux de TVA tunisienne (19%) */
export const TVA_RATE = 1.19
export const TVA_LABEL = '19%'

/** Navigation — définit les routes et les accès par rôle */
export const NAV_ITEMS = [
  { id: 'dashboard', path: '/dashboard', label: 'Tableau de bord', icon: 'LayoutDashboard', roles: [ROLES.SUPERADMIN, ROLES.TEAM] },
  { id: 'orders', path: '/orders', label: 'Commandes', icon: 'ClipboardList', roles: [ROLES.SUPERADMIN, ROLES.TEAM] },
  { id: 'configurator', path: '/configurator', label: 'Configurateur', icon: 'Calculator', roles: [ROLES.SUPERADMIN, ROLES.TEAM] },
  { id: 'stock', path: '/stock', label: 'Stock papier', icon: 'Package', roles: [ROLES.SUPERADMIN, ROLES.TEAM] },
  { id: 'clients', path: '/clients', label: 'Clients', icon: 'Users', roles: [ROLES.SUPERADMIN] },
  { id: 'reporting', path: '/reporting', label: 'Reporting', icon: 'BarChart3', roles: [ROLES.SUPERADMIN] },
  { id: 'messages', path: '/messages', label: 'Messages', icon: 'MessageSquare', roles: [ROLES.SUPERADMIN, ROLES.TEAM, ROLES.CLIENT] },
  { id: 'costs', path: '/costs', label: 'Paramètres coûts', icon: 'Settings', roles: [ROLES.SUPERADMIN] },
  { id: 'admin', path: '/admin', label: 'Utilisateurs', icon: 'Shield', roles: [ROLES.SUPERADMIN] },
]

/** Navigation portail client */
export const CLIENT_NAV_ITEMS = [
  { id: 'portal-orders', path: '/portal', label: 'Mes commandes', icon: 'ClipboardList' },
  { id: 'portal-quote', path: '/portal/quote', label: 'Demander un devis', icon: 'Calculator' },
  { id: 'portal-messages', path: '/portal/messages', label: 'Messages', icon: 'MessageSquare' },
]

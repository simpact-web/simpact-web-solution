// ═══════════════════════════════════════════════════════════
// SIMPACT ERP — Couche d'accès aux données (Services)
// Toutes les requêtes Supabase centralisées ici
// Mapping snake_case ↔ camelCase automatique via utils.js
// ═══════════════════════════════════════════════════════════
import { supabase } from '@/lib/supabase'
import { mapFromDB, mapToDB } from '@/lib/utils'

// ── Helper générique d'erreur ────────────────────────────
async function query(fn, label) {
  try {
    const { data, error } = await fn()
    if (error) {
      console.error(`[DB] ${label}:`, error.message)
      throw new Error(`${label}: ${error.message}`)
    }
    return data
  } catch (err) {
    console.error(`[DB] ${label}:`, err)
    throw err
  }
}

// ── Clients ──────────────────────────────────────────────
export async function getClients() {
  const data = await query(
    () => supabase.from('clients').select('*').order('name'),
    'getClients'
  )
  return data.map(mapFromDB)
}

export async function getClient(id) {
  const data = await query(
    () => supabase.from('clients').select('*').eq('id', id).single(),
    'getClient'
  )
  return mapFromDB(data)
}

export async function saveClient(client) {
  const row = mapToDB(client)
  if (client.id) {
    const data = await query(
      () => supabase.from('clients').update(row).eq('id', client.id).select().single(),
      'updateClient'
    )
    return mapFromDB(data)
  } else {
    const data = await query(
      () => supabase.from('clients').insert(row).select().single(),
      'insertClient'
    )
    return mapFromDB(data)
  }
}

export async function deleteClient(id) {
  await query(
    () => supabase.from('clients').delete().eq('id', id),
    'deleteClient'
  )
}

// ── Commandes ────────────────────────────────────────────
export async function getOrders(filters = {}) {
  let q = supabase
    .from('commandes')
    .select('*, commande_timeline(*)')
    .order('created_at', { ascending: false })

  if (filters.clientId) q = q.eq('client_id', filters.clientId)
  if (filters.status) q = q.eq('status', filters.status)
  if (filters.limit) q = q.limit(filters.limit)

  const data = await query(() => q, 'getOrders')
  return data.map(row => ({
    ...mapFromDB(row),
    timeline: (row.commande_timeline || []).map(mapFromDB),
  }))
}

export async function getOrder(id) {
  const data = await query(
    () => supabase
      .from('commandes')
      .select('*, commande_timeline(*)')
      .eq('id', id)
      .single(),
    'getOrder'
  )
  return {
    ...mapFromDB(data),
    timeline: (data.commande_timeline || []).map(mapFromDB),
  }
}

export async function createOrder(order) {
  const row = mapToDB(order)
  const data = await query(
    () => supabase.from('commandes').insert(row).select().single(),
    'createOrder'
  )
  // Ajouter l'entrée timeline initiale
  await query(
    () => supabase.from('commande_timeline').insert({
      commande_id: data.id,
      status: row.status || 'received',
      note: 'Commande créée',
    }),
    'createOrderTimeline'
  )
  return mapFromDB(data)
}

export async function updateOrderStatus(orderId, status, note = '') {
  // Met à jour le statut de la commande
  await query(
    () => supabase.from('commandes').update({ status }).eq('id', orderId),
    'updateOrderStatus'
  )
  // Ajoute une entrée dans la timeline
  await query(
    () => supabase.from('commande_timeline').insert({
      commande_id: orderId,
      status,
      note,
    }),
    'addTimelineEntry'
  )
}

export async function deleteOrder(id) {
  // Supprimer d'abord la timeline (FK)
  await query(
    () => supabase.from('commande_timeline').delete().eq('commande_id', id),
    'deleteOrderTimeline'
  )
  await query(
    () => supabase.from('commandes').delete().eq('id', id),
    'deleteOrder'
  )
}

// ── Stock ────────────────────────────────────────────────
export async function getStock() {
  const data = await query(
    () => supabase.from('stock').select('*').order('name'),
    'getStock'
  )
  return data.map(mapFromDB)
}

export async function saveStockItem(item) {
  const row = mapToDB(item)
  if (item.id) {
    const data = await query(
      () => supabase.from('stock').update(row).eq('id', item.id).select().single(),
      'updateStock'
    )
    return mapFromDB(data)
  } else {
    const data = await query(
      () => supabase.from('stock').insert(row).select().single(),
      'insertStock'
    )
    return mapFromDB(data)
  }
}

export async function addStockMovement(movement) {
  // Fetch current stock first to validate and compute new quantity atomically
  const item = await query(
    () => supabase.from('stock').select('qty').eq('id', movement.stockId).single(),
    'getStockQty'
  )

  const delta = movement.type === 'in' ? movement.qty : -movement.qty
  const newQty = item.qty + delta

  if (newQty < 0) {
    throw new Error(
      `Stock insuffisant — disponible : ${item.qty}, demandé : ${movement.qty}`
    )
  }

  // Insert the movement record with balance snapshot
  const row = mapToDB(movement)
  await query(
    () => supabase.from('stock_mouvements').insert({
      ...row,
      balance_after: newQty,
    }),
    'addStockMovement'
  )

  // Update the stock quantity
  await query(
    () => supabase.from('stock').update({ qty: newQty }).eq('id', movement.stockId),
    'updateStockQty'
  )
}

export async function deleteStock(id) {
  // Delete movement history first (FK constraint)
  await query(
    () => supabase.from('stock_mouvements').delete().eq('stock_id', id),
    'deleteStockMovements'
  )
  await query(
    () => supabase.from('stock').delete().eq('id', id),
    'deleteStock'
  )
}

export async function getStockMovements(stockId) {
  const data = await query(
    () => supabase
      .from('stock_mouvements')
      .select('*')
      .eq('stock_id', stockId)
      .order('created_at', { ascending: false }),
    'getStockMovements'
  )
  return data.map(mapFromDB)
}

// ── Messages ─────────────────────────────────────────────
export async function getMessages(userId, type = 'inbox') {
  const column = type === 'inbox' ? 'to_id' : 'from_id'
  const data = await query(
    () => supabase
      .from('messages')
      .select('*')
      .eq(column, userId)
      .order('created_at', { ascending: false }),
    'getMessages'
  )
  return data.map(mapFromDB)
}

export async function sendMessage(msg) {
  const row = mapToDB(msg)
  const data = await query(
    () => supabase.from('messages').insert(row).select().single(),
    'sendMessage'
  )
  return mapFromDB(data)
}

export async function markMessageRead(id) {
  await query(
    () => supabase.from('messages').update({ read: true }).eq('id', id),
    'markRead'
  )
}

export async function getUnreadCount(userId) {
  const { count, error } = await supabase
    .from('messages')
    .select('*', { count: 'exact', head: true })
    .eq('to_id', userId)
    .eq('read', false)
  if (error) {
    console.error('[DB] getUnreadCount:', error.message)
    return 0
  }
  return count || 0
}

// ── Utilisateurs ─────────────────────────────────────────
export async function getUsers() {
  const data = await query(
    () => supabase.from('utilisateurs').select('*').order('name'),
    'getUsers'
  )
  return data.map(mapFromDB)
}

export async function getUsersByRole(role) {
  const data = await query(
    () => supabase.from('utilisateurs').select('*').eq('role', role).order('name'),
    'getUsersByRole'
  )
  return data.map(mapFromDB)
}

// ── Paramètres de coûts ──────────────────────────────────
export async function getCostParams() {
  const data = await query(
    () => supabase.from('params_couts').select('*').eq('id', 1).single(),
    'getCostParams'
  )
  return data?.params || null
}

export async function saveCostParams(params, userId) {
  await query(
    () => supabase.from('params_couts').upsert({
      id: 1,
      params,
      updated_by: userId,
      updated_at: new Date().toISOString(),
    }),
    'saveCostParams'
  )
  // Sauvegarder l'historique
  await query(
    () => supabase.from('pricing_history').insert({
      params,
      created_by: userId,
      note: 'Mise à jour des paramètres',
    }),
    'savePricingHistory'
  )
}

// ── Reporting complet ─────────────────────────────────────
export async function getReportingData() {
  const [orders, clients] = await Promise.all([
    query(() => supabase
      .from('commandes')
      .select('id, status, product, price_ht, price_ttc, qty, client_id, created_at')
      .order('created_at', { ascending: true }),
      'reportOrders'),
    query(() => supabase.from('clients').select('id, name'), 'reportClients'),
  ])

  const now = new Date()
  const months = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    months.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleDateString('fr-TN', { month: 'short', year: '2-digit' }),
      revenue: 0, count: 0,
    })
  }

  orders.forEach(o => {
    const d = new Date(o.created_at)
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const m = months.find(x => x.key === k)
    if (m) { m.revenue += o.price_ttc || 0; m.count++ }
  })

  // Par produit
  const byProduct = {}
  orders.forEach(o => {
    if (!o.product) return
    if (!byProduct[o.product]) byProduct[o.product] = { count: 0, revenue: 0 }
    byProduct[o.product].count++
    byProduct[o.product].revenue += o.price_ttc || 0
  })

  // Par statut
  const byStatus = {}
  orders.forEach(o => {
    byStatus[o.status] = (byStatus[o.status] || 0) + 1
  })

  // Top clients
  const byClient = {}
  orders.forEach(o => {
    const cl = clients.find(c => c.id === o.client_id)
    const name = cl?.name || 'Client inconnu'
    if (!byClient[name]) byClient[name] = { revenue: 0, count: 0 }
    byClient[name].revenue += o.price_ttc || 0
    byClient[name].count++
  })
  const topClients = Object.entries(byClient)
    .map(([name, d]) => ({ name, ...d }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 8)

  const totalRevenue = orders.reduce((s, o) => s + (o.price_ttc || 0), 0)
  const totalHT = orders.reduce((s, o) => s + (o.price_ht || 0), 0)
  const doneOrders = orders.filter(o => o.status === 'done')

  return { months, byProduct, byStatus, topClients, totalRevenue, totalHT, orders, clients }
}

// ── Statistiques Dashboard ───────────────────────────────
export async function getDashboardStats() {
  const [orders, clients, stock] = await Promise.all([
    query(() => supabase.from('commandes').select('id, status, price_ttc, created_at'), 'statsOrders'),
    query(() => supabase.from('clients').select('id'), 'statsClients'),
    query(() => supabase.from('stock').select('id, qty, min_alert'), 'statsStock'),
  ])

  const now = new Date()
  const thisMonth = orders.filter(o => {
    const d = new Date(o.created_at)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  })

  return {
    totalOrders: orders.length,
    ordersThisMonth: thisMonth.length,
    revenueThisMonth: thisMonth.reduce((sum, o) => sum + (o.price_ttc || 0), 0),
    pendingOrders: orders.filter(o => o.status !== 'done' && o.status !== 'cancelled').length,
    totalClients: clients.length,
    stockAlerts: stock.filter(s => s.qty <= s.min_alert).length,
  }
}

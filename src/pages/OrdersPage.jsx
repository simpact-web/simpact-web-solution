// ═══════════════════════════════════════════════════════════
// SIMPACT ERP v2 — Page Commandes (CRUD complet + Pipeline)
// ═══════════════════════════════════════════════════════════
import { useState, useEffect, useMemo } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { getOrders, getClients, createOrder, updateOrderStatus, deleteOrder } from '@/services/db'
import { formatDT, timeAgo, formatDate } from '@/lib/utils'
import { ORDER_STATUS, ORDER_STATUS_LABELS, ORDER_STATUS_COLORS, PRODUCT_LABELS, TVA_RATE } from '@/constants'
import StatusBadge from '@/components/ui/StatusBadge'
import Modal from '@/components/ui/Modal'
import Spinner from '@/components/ui/Spinner'
import { Plus, ChevronRight, Trash2, Eye } from 'lucide-react'

// ── Colonne Pipeline ─────────────────────────────
function StatusColumn({ status, orders, onSelect }) {
  const color = ORDER_STATUS_COLORS[status]
  return (
    <div className="card" style={{ flex: 1, minWidth: 220 }}>
      <div className="flex items-center gap-8 mb-16">
        <div style={{ width: 10, height: 10, borderRadius: '50%', background: color }} />
        <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{ORDER_STATUS_LABELS[status]}</span>
        <span className="badge" style={{ background: '#f0f2f5', fontSize: '0.75rem' }}>{orders.length}</span>
      </div>
      {orders.map(order => (
        <div key={order.id} onClick={() => onSelect(order)}
          style={{ padding: '10px 12px', marginBottom: 8, borderRadius: 8, border: '1px solid var(--border)', cursor: 'pointer', transition: 'box-shadow 0.2s' }}
          onMouseEnter={e => e.currentTarget.style.boxShadow = 'var(--shadow-md)'}
          onMouseLeave={e => e.currentTarget.style.boxShadow = 'none'}>
          <div style={{ fontWeight: 500, fontSize: '0.85rem' }}>{order.clientName}</div>
          <div className="text-muted" style={{ fontSize: '0.78rem' }}>{PRODUCT_LABELS[order.product] || order.product} · {order.qty} ex</div>
          <div className="flex justify-between items-center mt-16">
            <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--gold-dark)' }}>{formatDT(order.priceTTC)}</span>
            <span className="text-muted" style={{ fontSize: '0.7rem' }}>{timeAgo(order.createdAt)}</span>
          </div>
        </div>
      ))}
      {orders.length === 0 && <div className="text-muted" style={{ fontSize: '0.8rem', textAlign: 'center', padding: 16 }}>Aucune commande</div>}
    </div>
  )
}

// ── Détail commande ──────────────────────────────
function OrderDetail({ order, onClose, onStatusChange, onDelete }) {
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(false)
  const { isAdmin } = useAuth()
  const statusFlow = [ORDER_STATUS.RECEIVED, ORDER_STATUS.BAT, ORDER_STATUS.PRODUCTION, ORDER_STATUS.DONE]
  const currentIdx = statusFlow.indexOf(order.status)
  const nextStatus = currentIdx < statusFlow.length - 1 ? statusFlow[currentIdx + 1] : null

  async function handleAdvance() {
    if (!nextStatus) return
    setLoading(true)
    await onStatusChange(order.id, nextStatus, note)
    setNote('')
    setLoading(false)
  }

  return (
    <Modal title={`Commande #${order.id}`} onClose={onClose}
      footer={<>
        {isAdmin && <button className="btn btn-danger btn-sm" onClick={() => onDelete(order.id)}><Trash2 size={14} /> Supprimer</button>}
        <button className="btn btn-outline" onClick={onClose}>Fermer</button>
        {nextStatus && <button className="btn btn-gold" onClick={handleAdvance} disabled={loading}>
          {loading ? <Spinner size={16} /> : <>{`Passer en ${ORDER_STATUS_LABELS[nextStatus]}`} <ChevronRight size={16} /></>}
        </button>}
      </>}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div><div className="form-label">Client</div><div style={{ fontWeight: 500 }}>{order.clientName}</div></div>
        <div><div className="form-label">Produit</div><div>{PRODUCT_LABELS[order.product] || order.product}</div></div>
        <div><div className="form-label">Quantité</div><div className="mono">{order.qty} ex</div></div>
        <div><div className="form-label">Statut</div><StatusBadge status={order.status} /></div>
        <div><div className="form-label">Prix HT</div><div className="mono">{formatDT(order.priceHT)}</div></div>
        <div><div className="form-label">Prix TTC</div><div className="mono" style={{ fontWeight: 600, color: 'var(--gold-dark)' }}>{formatDT(order.priceTTC)}</div></div>
      </div>
      {order.specs && <div className="mt-16">
        <div className="form-label">Spécifications</div>
        <div style={{ fontSize: '0.85rem', background: 'var(--bg-hover)', padding: 12, borderRadius: 8 }}>
          {typeof order.specs === 'object' ? Object.entries(order.specs).map(([k, v]) => <div key={k}><strong>{k}:</strong> {String(v)}</div>) : String(order.specs)}
        </div>
      </div>}
      <div className="mt-16">
        <div className="form-label">Historique</div>
        <div style={{ borderLeft: '2px solid var(--border)', paddingLeft: 16, marginLeft: 8 }}>
          {(order.timeline || []).map((t, i) => (
            <div key={i} style={{ marginBottom: 12 }}>
              <div className="flex items-center gap-8">
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: ORDER_STATUS_COLORS[t.status] || 'var(--border)', marginLeft: -21 }} />
                <StatusBadge status={t.status} />
                <span className="text-muted" style={{ fontSize: '0.75rem' }}>{formatDate(t.createdAt)}</span>
              </div>
              {t.note && <div style={{ fontSize: '0.8rem', marginTop: 4 }}>{t.note}</div>}
            </div>
          ))}
        </div>
      </div>
      {nextStatus && <div className="mt-16">
        <div className="form-label">Note (optionnelle)</div>
        <input className="form-control" placeholder="Ajouter une note..." value={note} onChange={e => setNote(e.target.value)} />
      </div>}
    </Modal>
  )
}

// ── Formulaire nouvelle commande ─────────────────
function NewOrderModal({ onClose, onSave, clients }) {
  const [form, setForm] = useState({ clientId: '', clientName: '', product: 'cdv', qty: 100, priceHT: '', priceTTC: '', note: '' })
  const [loading, setLoading] = useState(false)

  function handleClientChange(clientId) {
    const client = clients.find(c => c.id === parseInt(clientId))
    setForm(prev => ({ ...prev, clientId: parseInt(clientId), clientName: client?.name || '' }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.clientId || !form.qty) return
    setLoading(true)
    try {
      await onSave({ ...form, priceHT: parseFloat(form.priceHT) || 0, priceTTC: parseFloat(form.priceTTC) || 0, status: ORDER_STATUS.RECEIVED })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal title="Nouvelle commande" onClose={onClose}
      footer={<>
        <button className="btn btn-outline" onClick={onClose}>Annuler</button>
        <button type="submit" form="new-order-form" className="btn btn-primary" disabled={loading}>{loading ? <Spinner size={16} /> : 'Créer la commande'}</button>
      </>}>
      <form id="new-order-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Client</label>
          <select className="form-control" value={form.clientId} onChange={e => handleClientChange(e.target.value)} required>
            <option value="">— Sélectionner —</option>
            {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Produit</label>
            <select className="form-control" value={form.product} onChange={e => setForm(p => ({ ...p, product: e.target.value }))}>
              {Object.entries(PRODUCT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Quantité</label>
            <input type="number" className="form-control" value={form.qty} onChange={e => setForm(p => ({ ...p, qty: parseInt(e.target.value) }))} required min="1" />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Prix HT (DT)</label>
            <input type="number" step="0.001" className="form-control" value={form.priceHT} onChange={e => setForm(p => ({ ...p, priceHT: e.target.value, priceTTC: (parseFloat(e.target.value) * TVA_RATE).toFixed(3) }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Prix TTC (DT)</label>
            <input type="number" step="0.001" className="form-control" value={form.priceTTC} onChange={e => setForm(p => ({ ...p, priceTTC: e.target.value }))} />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Note</label>
          <input className="form-control" value={form.note} onChange={e => setForm(p => ({ ...p, note: e.target.value }))} placeholder="Instructions spéciales..." />
        </div>
      </form>
    </Modal>
  )
}

// ═══════════════════════════════════════════════════
// PAGE PRINCIPALE COMMANDES
// ═══════════════════════════════════════════════════
export default function OrdersPage() {
  const [orders, setOrders] = useState([])
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('pipeline')
  const [filterStatus, setFilterStatus] = useState('')
  const [selected, setSelected] = useState(null)
  const [showNew, setShowNew] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const toast = useToast()

  async function loadData() {
    try {
      const [o, c] = await Promise.all([getOrders(), getClients()])
      setOrders(o); setClients(c)
    } catch { toast.error('Erreur chargement des commandes') }
    finally { setLoading(false) }
  }

  useEffect(() => { loadData() }, [])

  const filtered = useMemo(() => filterStatus ? orders.filter(o => o.status === filterStatus) : orders, [orders, filterStatus])
  const byStatus = useMemo(() => {
    const map = {}
    for (const s of Object.values(ORDER_STATUS)) map[s] = []
    for (const o of orders) if (map[o.status]) map[o.status].push(o)
    return map
  }, [orders])

  async function handleStatusChange(orderId, newStatus, note) {
    try {
      await updateOrderStatus(orderId, newStatus, note)
      toast.success('Statut mis à jour')
      setSelected(null)
      await loadData()
    } catch (err) {
      toast.error('Erreur mise à jour : ' + (err.message || 'inconnue'))
    }
  }
  async function handleDelete(orderId) {
    setConfirmDeleteId(orderId)
  }

  async function confirmDelete() {
    if (!confirmDeleteId) return
    try {
      await deleteOrder(confirmDeleteId)
      toast.success('Commande supprimée')
      setSelected(null)
      setConfirmDeleteId(null)
      await loadData()
    } catch (err) {
      toast.error('Erreur suppression : ' + (err.message || 'inconnue'))
      setConfirmDeleteId(null)
    }
  }
  async function handleCreate(data) {
    try {
      await createOrder(data)
      toast.success('Commande créée')
      setShowNew(false)
      await loadData()
    } catch (err) {
      toast.error('Erreur création : ' + (err.message || 'inconnue'))
      // Do NOT close the modal on error — let user retry
    }
  }

  if (loading) return <div className="empty-state"><Spinner size={40} /></div>

  return (
    <>
      <div className="flex justify-between items-center mb-24">
        <h1 style={{ fontSize: '1.3rem', fontWeight: 600 }}>Gestion des commandes</h1>
        <div className="flex gap-8">
          <button className={`btn btn-sm ${view === 'pipeline' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setView('pipeline')}>Pipeline</button>
          <button className={`btn btn-sm ${view === 'table' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setView('table')}>Tableau</button>
          {view === 'table' && (
            <select className="form-control" style={{ width: 'auto' }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="">Tous les statuts</option>
              {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          )}
          <button className="btn btn-gold" onClick={() => setShowNew(true)}><Plus size={16} /> Nouvelle commande</button>
        </div>
      </div>

      {view === 'pipeline' && (
        <div className="flex gap-16" style={{ overflowX: 'auto' }}>
          {[ORDER_STATUS.RECEIVED, ORDER_STATUS.BAT, ORDER_STATUS.PRODUCTION, ORDER_STATUS.DONE].map(s => (
            <StatusColumn key={s} status={s} orders={byStatus[s] || []} onSelect={setSelected} />
          ))}
        </div>
      )}

      {view === 'table' && (
        <div className="card">
          {filtered.length === 0 ? <div className="empty-state"><h3>Aucune commande</h3></div> : (
            <div className="table-wrapper">
              <table>
                <thead><tr><th>ID</th><th>Client</th><th>Produit</th><th>Qté</th><th>HT</th><th>TTC</th><th>Statut</th><th>Date</th><th></th></tr></thead>
                <tbody>
                  {filtered.map(o => (
                    <tr key={o.id}>
                      <td className="mono" style={{ fontSize: '0.8rem' }}>{o.id}</td>
                      <td>{o.clientName}</td><td>{PRODUCT_LABELS[o.product] || o.product}</td>
                      <td className="mono">{o.qty}</td><td className="mono">{formatDT(o.priceHT)}</td>
                      <td className="mono">{formatDT(o.priceTTC)}</td><td><StatusBadge status={o.status} /></td>
                      <td className="text-muted">{timeAgo(o.createdAt)}</td>
                      <td><button className="btn btn-outline btn-sm" onClick={() => setSelected(o)}><Eye size={14} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {selected && <OrderDetail order={selected} onClose={() => setSelected(null)} onStatusChange={handleStatusChange} onDelete={handleDelete} />}
      {showNew && <NewOrderModal onClose={() => setShowNew(false)} onSave={handleCreate} clients={clients} />}

      {confirmDeleteId && (
        <Modal title="Supprimer la commande" onClose={() => setConfirmDeleteId(null)}>
          <div className="modal-body">
            <p>Voulez-vous vraiment supprimer cette commande ?</p>
            <p style={{ color: 'var(--muted)', marginTop: 8, fontSize: '.88rem' }}>
              La timeline associée sera également supprimée. Cette action est irréversible.
            </p>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={() => setConfirmDeleteId(null)}>Annuler</button>
            <button className="btn btn-danger" onClick={confirmDelete}>Supprimer</button>
          </div>
        </Modal>
      )}
    </>
  )
}

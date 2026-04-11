import { useState, useEffect, useMemo } from 'react'
import {
  Plus, AlertTriangle, ArrowDownCircle, ArrowUpCircle,
  Edit, Trash2, History, Package
} from 'lucide-react'
import { getStock, saveStockItem, addStockMovement, getStockMovements, deleteStock } from '@/services/db'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { formatDateTime } from '@/lib/utils'
import Modal from '@/components/ui/Modal'
import Spinner from '@/components/ui/Spinner'
import KpiCard from '@/components/ui/KpiCard'

// ── Formulaire article ───────────────────────────────────
const EMPTY_ITEM = { name: '', qty: 0, minAlert: 10, unit: 'feuilles', note: '' }

function ItemModal({ item, onSave, onClose }) {
  const [form, setForm] = useState(item || EMPTY_ITEM)
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.warning('Le nom est obligatoire')
      return
    }
    setSaving(true)
    try {
      await onSave({ ...form, qty: +form.qty || 0, minAlert: +form.minAlert || 0 })
      onClose()
    } catch (e) {
      toast.error('Erreur : ' + e.message)
    } finally {
      setSaving(false)
    }
  }

  const F = (field) => ({
    value: form[field],
    onChange: e => setForm(f => ({ ...f, [field]: e.target.value }))
  })

  return (
    <Modal title={item?.id ? "Modifier l'article" : 'Nouvel article'} onClose={onClose}>
      <div className="modal-body">
        <div className="form-row">
          <label>Nom / Référence *</label>
          <input type="text" placeholder="Ex: Couché Mat 135g SRA3" {...F('name')} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <div className="form-row">
            <label>Quantité</label>
            <input type="number" min="0" {...F('qty')} />
          </div>
          <div className="form-row">
            <label>Seuil alerte</label>
            <input type="number" min="0" {...F('minAlert')} />
          </div>
          <div className="form-row">
            <label>Unité</label>
            <select {...F('unit')}>
              <option>feuilles</option>
              <option>rames</option>
              <option>kg</option>
              <option>boîtes</option>
              <option>rouleaux</option>
              <option>litres</option>
              <option>pièces</option>
            </select>
          </div>
        </div>
        <div className="form-row">
          <label>Note interne</label>
          <input type="text" placeholder="Fournisseur, référence commande…" {...F('note')} />
        </div>
      </div>
      <div className="modal-footer">
        <button className="btn btn-ghost" onClick={onClose}>Annuler</button>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </div>
    </Modal>
  )
}

// ── Modal mouvement ──────────────────────────────────────
function MovementModal({ item, onSave, onClose }) {
  const [form, setForm] = useState({ type: 'in', qty: 1, note: '' })
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  const handleSave = async () => {
    const qty = +form.qty
    if (!qty || qty < 1) {
      toast.warning('La quantité doit être ≥ 1')
      return
    }
    if (form.type === 'out' && qty > item.qty) {
      toast.warning(`Stock insuffisant — disponible : ${item.qty} ${item.unit}`)
      return
    }
    setSaving(true)
    try {
      await onSave({ stockId: item.id, type: form.type, qty, note: form.note })
      onClose()
    } catch (e) {
      toast.error('Erreur : ' + e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={`Mouvement — ${item.name}`} onClose={onClose}>
      <div className="modal-body">
        {/* Type de mouvement */}
        <div className="form-row">
          <label>Type de mouvement</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {[
              { type: 'in', label: 'Entrée stock', icon: ArrowDownCircle, color: '#10b981' },
              { type: 'out', label: 'Sortie stock', icon: ArrowUpCircle, color: '#ef4444' },
            ].map(({ type, label, icon: Icon, color }) => (
              <button key={type} type="button"
                onClick={() => setForm(f => ({ ...f, type }))}
                style={{
                  padding: '14px',
                  borderRadius: 8,
                  border: `2px solid ${form.type === type ? color : 'var(--border)'}`,
                  background: form.type === type ? `${color}14` : 'transparent',
                  cursor: 'pointer',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                  color: form.type === type ? color : 'var(--text)',
                  fontWeight: form.type === type ? 600 : 400,
                  transition: 'all .15s',
                }}>
                <Icon size={22} />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Quantité */}
        <div className="form-row">
          <label>Quantité ({item.unit})</label>
          <input type="number" min="1" value={form.qty}
            onChange={e => setForm(f => ({ ...f, qty: e.target.value }))} />
        </div>

        {/* Stock actuel + aperçu */}
        <div style={{
          background: 'var(--bg-subtle)', padding: 12, borderRadius: 8,
          fontSize: '.85rem', display: 'flex', justifyContent: 'space-between'
        }}>
          <span>Stock actuel : <strong>{item.qty} {item.unit}</strong></span>
          <span>Après mouvement : <strong>
            {form.type === 'in'
              ? item.qty + (+form.qty || 0)
              : Math.max(0, item.qty - (+form.qty || 0))} {item.unit}
          </strong></span>
        </div>

        {/* Note */}
        <div className="form-row">
          <label>Note</label>
          <input type="text" placeholder="Commande fournisseur, job client…"
            value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} />
        </div>
      </div>
      <div className="modal-footer">
        <button className="btn btn-ghost" onClick={onClose}>Annuler</button>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Enregistrement…' : 'Valider le mouvement'}
        </button>
      </div>
    </Modal>
  )
}

// ── Modal historique ─────────────────────────────────────
function HistoryModal({ item, onClose }) {
  const [movements, setMovements] = useState([])
  const [loading, setLoading] = useState(true)
  const toast = useToast()

  useEffect(() => {
    ;(async () => {
      try {
        setMovements(await getStockMovements(item.id))
      } catch (e) {
        toast.error('Erreur chargement historique')
      } finally {
        setLoading(false)
      }
    })()
  }, [item.id])

  return (
    <Modal title={`Historique — ${item.name}`} onClose={onClose}>
      <div className="modal-body" style={{ maxHeight: 400 }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 32 }}><Spinner /></div>
        ) : movements.length === 0 ? (
          <div className="empty-state"><p>Aucun mouvement enregistré.</p></div>
        ) : (
          <table style={{ width: '100%', fontSize: '.85rem' }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Date</th>
                <th style={{ textAlign: 'center' }}>Type</th>
                <th style={{ textAlign: 'right' }}>Qté</th>
                <th style={{ textAlign: 'right' }}>Après</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {movements.map(m => (
                <tr key={m.id}>
                  <td style={{ color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                    {formatDateTime(m.createdAt)}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {m.type === 'in'
                      ? <span style={{ color: '#10b981', fontWeight: 600 }}>↓ Entrée</span>
                      : <span style={{ color: '#ef4444', fontWeight: 600 }}>↑ Sortie</span>}
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>
                    {m.type === 'in' ? '+' : '−'}{m.qty}
                  </td>
                  <td style={{ textAlign: 'right', color: 'var(--muted)' }}>
                    {m.balanceAfter ?? '—'}
                  </td>
                  <td style={{ color: 'var(--muted)', fontSize: '.78rem' }}>{m.note || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="modal-footer">
        <button className="btn btn-ghost" onClick={onClose}>Fermer</button>
      </div>
    </Modal>
  )
}

// ═══════════════════════════════════════════════════════════
// PAGE PRINCIPALE
// ═══════════════════════════════════════════════════════════
export default function StockPage() {
  const toast = useToast()
  const { isAdmin, isTeam } = useAuth()
  const canEdit = isAdmin || isTeam

  const [stock, setStock] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all') // all | alert
  const [search, setSearch] = useState('')

  // Modals
  const [editItem, setEditItem] = useState(null)      // null | item (new/edit)
  const [moveItem, setMoveItem] = useState(null)       // null | item
  const [historyItem, setHistoryItem] = useState(null) // null | item
  const [confirmDelete, setConfirmDelete] = useState(null)

  async function load() {
    try {
      const data = await getStock()
      setStock(data)
    } catch (e) {
      toast.error('Erreur chargement du stock')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  // Filtres
  const filtered = useMemo(() => {
    let items = stock
    if (filter === 'alert') items = items.filter(i => i.qty <= i.minAlert)
    if (search) {
      const s = search.toLowerCase()
      items = items.filter(i => i.name?.toLowerCase().includes(s))
    }
    return items
  }, [stock, filter, search])

  // KPIs
  const totalItems = stock.length
  const alertItems = stock.filter(i => i.qty <= i.minAlert).length
  const criticalItems = stock.filter(i => i.qty === 0).length

  const handleSaveItem = async (item) => {
    const saved = await saveStockItem(item)
    if (item.id) {
      setStock(s => s.map(x => x.id === saved.id ? saved : x))
      toast.success('Article mis à jour')
    } else {
      setStock(s => [...s, saved])
      toast.success('Article ajouté')
    }
  }

  const handleMovement = async (movement) => {
    await addStockMovement(movement)
    toast.success('Mouvement enregistré')
    // Recharger pour avoir la quantité à jour
    await load()
  }

  const handleDelete = async (item) => {
    try {
      await deleteStock(item.id)
      setStock(s => s.filter(x => x.id !== item.id))
      toast.success('Article supprimé')
    } catch (e) {
      toast.error('Erreur suppression : ' + e.message)
    }
    setConfirmDelete(null)
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 64 }}>
        <Spinner />
      </div>
    )
  }

  return (
    <>
      {/* En-tête */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: '1.3rem', fontWeight: 600 }}>Stock papier</h1>
          <p style={{ color: 'var(--muted)', marginTop: 4, fontSize: '.88rem' }}>
            Gestion des consommables et matières premières
          </p>
        </div>
        {canEdit && (
          <button className="btn btn-primary" onClick={() => setEditItem({})}>
            <Plus size={16} /> Nouvel article
          </button>
        )}
      </div>

      {/* KPIs */}
      <div className="kpi-grid" style={{ marginBottom: 20 }}>
        <KpiCard label="Articles en stock" value={totalItems} icon={<Package size={24} />} color="navy" />
        <KpiCard label="Alertes stock bas" value={alertItems} icon={<AlertTriangle size={24} />}
          color={alertItems > 0 ? 'red' : 'green'} />
        <KpiCard label="Ruptures de stock" value={criticalItems} icon={<AlertTriangle size={24} />}
          color={criticalItems > 0 ? 'red' : 'green'} />
      </div>

      {/* Barre de recherche + filtres */}
      <div className="card" style={{ marginBottom: 16, padding: '12px 16px', display: 'flex', gap: 12, alignItems: 'center' }}>
        <input
          type="search"
          placeholder="Rechercher un article…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ flex: 1 }}
        />
        <div style={{ display: 'flex', gap: 8 }}>
          {[
            { key: 'all', label: 'Tout le stock' },
            { key: 'alert', label: `Alertes (${alertItems})` },
          ].map(({ key, label }) => (
            <button key={key}
              className={`btn ${filter === key ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setFilter(key)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tableau */}
      <div className="card" style={{ padding: 0 }}>
        {filtered.length === 0 ? (
          <div className="empty-state" style={{ padding: 48 }}>
            <Package size={40} style={{ opacity: .3 }} />
            <p style={{ marginTop: 12 }}>
              {filter === 'alert' ? 'Aucune alerte de stock.' : 'Aucun article trouvé.'}
            </p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Article / Référence</th>
                  <th style={{ textAlign: 'center' }}>Quantité</th>
                  <th style={{ textAlign: 'center' }}>Seuil alerte</th>
                  <th style={{ textAlign: 'center' }}>Unité</th>
                  <th style={{ textAlign: 'center' }}>Statut</th>
                  <th>Note</th>
                  {canEdit && <th style={{ textAlign: 'right' }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map(item => {
                  const isCritical = item.qty === 0
                  const isLow = !isCritical && item.qty <= item.minAlert
                  return (
                    <tr key={item.id} style={{
                      background: isCritical
                        ? 'rgba(239,68,68,.05)'
                        : isLow ? 'rgba(245,158,11,.04)' : 'transparent'
                    }}>
                      <td style={{ fontWeight: 500 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          {(isCritical || isLow) && (
                            <AlertTriangle size={14}
                              style={{ color: isCritical ? '#ef4444' : '#f59e0b', flexShrink: 0 }} />
                          )}
                          {item.name}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: 700, fontSize: '1.1rem',
                        color: isCritical ? '#ef4444' : isLow ? '#f59e0b' : 'var(--text)' }}>
                        {item.qty}
                      </td>
                      <td style={{ textAlign: 'center', color: 'var(--muted)' }}>
                        {item.minAlert}
                      </td>
                      <td style={{ textAlign: 'center', color: 'var(--muted)', fontSize: '.85rem' }}>
                        {item.unit}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {isCritical ? (
                          <span className="badge badge-cancelled">Rupture</span>
                        ) : isLow ? (
                          <span className="badge badge-bat">Stock bas</span>
                        ) : (
                          <span className="badge badge-done">OK</span>
                        )}
                      </td>
                      <td style={{ color: 'var(--muted)', fontSize: '.83rem' }}>
                        {item.note || '—'}
                      </td>
                      {canEdit && (
                        <td>
                          <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                            <button className="btn btn-ghost"
                              title="Historique"
                              onClick={() => setHistoryItem(item)}
                              style={{ padding: '6px 8px' }}>
                              <History size={15} />
                            </button>
                            <button className="btn btn-ghost"
                              title="Entrée / Sortie"
                              onClick={() => setMoveItem(item)}
                              style={{ padding: '6px 8px', color: '#10b981' }}>
                              <ArrowDownCircle size={15} />
                            </button>
                            <button className="btn btn-ghost"
                              title="Modifier"
                              onClick={() => setEditItem(item)}
                              style={{ padding: '6px 8px' }}>
                              <Edit size={15} />
                            </button>
                            <button className="btn btn-ghost"
                              title="Supprimer"
                              onClick={() => setConfirmDelete(item)}
                              style={{ padding: '6px 8px', color: '#ef4444' }}>
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal ajout/édition article */}
      {editItem !== null && (
        <ItemModal
          item={editItem?.id ? editItem : null}
          onSave={handleSaveItem}
          onClose={() => setEditItem(null)}
        />
      )}

      {/* Modal mouvement */}
      {moveItem && (
        <MovementModal
          item={moveItem}
          onSave={handleMovement}
          onClose={() => setMoveItem(null)}
        />
      )}

      {/* Modal historique */}
      {historyItem && (
        <HistoryModal
          item={historyItem}
          onClose={() => setHistoryItem(null)}
        />
      )}

      {/* Confirmation suppression */}
      {confirmDelete && (
        <Modal title="Supprimer l'article" onClose={() => setConfirmDelete(null)}>
          <div className="modal-body">
            <p>Voulez-vous vraiment supprimer <strong>{confirmDelete.name}</strong> ?</p>
            <p style={{ color: 'var(--muted)', marginTop: 8, fontSize: '.88rem' }}>
              L'historique des mouvements sera également supprimé.
            </p>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost" onClick={() => setConfirmDelete(null)}>Annuler</button>
            <button className="btn btn-danger" onClick={() => handleDelete(confirmDelete)}>
              Supprimer
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}

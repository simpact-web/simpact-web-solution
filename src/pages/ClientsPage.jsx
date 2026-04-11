import { useState, useEffect } from 'react'
import { useToast } from '@/contexts/ToastContext'
import { getClients, saveClient, deleteClient } from '@/services/db'
import Modal from '@/components/ui/Modal'
import Spinner from '@/components/ui/Spinner'
import { Plus, Building2, Edit, Trash2 } from 'lucide-react'
import { SECTORS } from '@/constants'

const EMPTY_CLIENT = { name: '', sector: '', email: '', phone: '', address: '', remise: 0, note: '' }

function ClientModal({ client, onSave, onClose }) {
  const isEdit = !!client?.id
  const [form, setForm] = useState(isEdit ? { ...client } : EMPTY_CLIENT)
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  const F = (field) => ({
    value: form[field] ?? '',
    onChange: e => setForm(f => ({ ...f, [field]: e.target.value })),
  })

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.warning('Le nom du client est obligatoire')
      return
    }
    setSaving(true)
    try {
      await onSave(form)
      onClose()
    } catch (e) {
      toast.error('Erreur : ' + e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={isEdit ? 'Modifier le client' : 'Nouveau client'} onClose={onClose}>
      <div className="modal-body">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="form-row" style={{ gridColumn: '1 / -1' }}>
            <label>Nom de la société *</label>
            <input type="text" placeholder="Ex: SIMPACT SARL" {...F('name')} />
          </div>
          <div className="form-row">
            <label>Secteur</label>
            <select {...F('sector')}>
              <option value="">— Choisir —</option>
              {Object.values(SECTORS).map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <label>Remise (%)</label>
            <input type="number" min="0" max="50" step="0.5" {...F('remise')} />
          </div>
          <div className="form-row">
            <label>Email</label>
            <input type="email" placeholder="contact@societe.tn" {...F('email')} />
          </div>
          <div className="form-row">
            <label>Téléphone</label>
            <input type="tel" placeholder="+216 XX XXX XXX" {...F('phone')} />
          </div>
          <div className="form-row" style={{ gridColumn: '1 / -1' }}>
            <label>Adresse</label>
            <input type="text" placeholder="Adresse complète" {...F('address')} />
          </div>
          <div className="form-row" style={{ gridColumn: '1 / -1' }}>
            <label>Note interne</label>
            <input type="text" placeholder="Informations internes…" {...F('note')} />
          </div>
        </div>
      </div>
      <div className="modal-footer">
        <button className="btn btn-ghost" onClick={onClose}>Annuler</button>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Enregistrement…' : isEdit ? 'Mettre à jour' : 'Créer le client'}
        </button>
      </div>
    </Modal>
  )
}

export default function ClientsPage() {
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [editClient, setEditClient] = useState(null)   // null | {} | client
  const [confirmDelete, setConfirmDelete] = useState(null)
  const toast = useToast()

  async function load() {
    try {
      const data = await getClients()
      setClients(data)
    } catch (err) {
      toast.error('Erreur chargement des clients')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const handleSave = async (form) => {
    const saved = await saveClient(form)
    if (form.id) {
      setClients(cs => cs.map(c => c.id === saved.id ? saved : c))
      toast.success('Client mis à jour')
    } else {
      setClients(cs => [...cs, saved])
      toast.success('Client créé')
    }
  }

  const handleDelete = async (client) => {
    try {
      await deleteClient(client.id)
      setClients(cs => cs.filter(c => c.id !== client.id))
      toast.success('Client supprimé')
    } catch (e) {
      toast.error('Erreur suppression : ' + e.message)
    } finally {
      setConfirmDelete(null)
    }
  }

  if (loading) return <div className="empty-state"><Spinner size={40} /></div>

  return (
    <>
      <div className="flex justify-between items-center mb-24">
        <h1 style={{ fontSize: '1.3rem', fontWeight: 600 }}>
          Gestion des clients
          <span style={{ fontSize: '0.85rem', fontWeight: 400, color: 'var(--muted)', marginLeft: 10 }}>
            {clients.length} client{clients.length !== 1 ? 's' : ''}
          </span>
        </h1>
        <button className="btn btn-primary" onClick={() => setEditClient({})}>
          <Plus size={16} /> Nouveau client
        </button>
      </div>

      {clients.length === 0 ? (
        <div className="empty-state card">
          <Building2 size={40} style={{ opacity: 0.3 }} />
          <p style={{ marginTop: 12 }}>Aucun client enregistré.</p>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setEditClient({})}>
            <Plus size={16} /> Ajouter le premier client
          </button>
        </div>
      ) : (
        <div className="kpi-grid">
          {clients.map(client => (
            <div key={client.id} className="card" style={{ cursor: 'default' }}>
              <div className="flex items-center gap-16">
                {client.logoUrl ? (
                  <img
                    src={client.logoUrl}
                    alt=""
                    style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'contain' }}
                  />
                ) : (
                  <div className="kpi-icon blue"><Building2 size={20} /></div>
                )}
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {client.name}
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                    {client.sector || '—'}
                  </div>
                </div>
              </div>

              {client.remise > 0 && (
                <div className="text-gold mono mt-16" style={{ fontSize: '0.85rem' }}>
                  Remise : {client.remise}%
                </div>
              )}

              {client.email && (
                <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: 8, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {client.email}
                </div>
              )}

              <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                <button
                  className="btn btn-ghost"
                  title="Modifier"
                  onClick={() => setEditClient(client)}
                  style={{ padding: '6px 10px' }}
                >
                  <Edit size={14} />
                </button>
                <button
                  className="btn btn-ghost"
                  title="Supprimer"
                  onClick={() => setConfirmDelete(client)}
                  style={{ padding: '6px 10px', color: '#ef4444' }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal création/édition */}
      {editClient !== null && (
        <ClientModal
          client={editClient?.id ? editClient : null}
          onSave={handleSave}
          onClose={() => setEditClient(null)}
        />
      )}

      {/* Confirmation suppression */}
      {confirmDelete && (
        <Modal title="Supprimer le client" onClose={() => setConfirmDelete(null)}>
          <div className="modal-body">
            <p>Voulez-vous vraiment supprimer <strong>{confirmDelete.name}</strong> ?</p>
            <p style={{ color: 'var(--muted)', marginTop: 8, fontSize: '.88rem' }}>
              Les commandes associées devront être traitées séparément.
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

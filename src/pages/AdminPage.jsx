import { useState, useEffect } from 'react'
import { Plus, Edit, Trash2, Shield, UserCheck, User, RefreshCw } from 'lucide-react'
import { getUsers, getClients } from '@/services/db'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { supabase } from '@/lib/supabase'
import { ROLES, ROLE_LABELS } from '@/constants'
import Modal from '@/components/ui/Modal'
import Spinner from '@/components/ui/Spinner'

// ── Couleurs par rôle ─────────────────────────────────────
const ROLE_COLORS = {
  [ROLES.SUPERADMIN]: { bg: '#ef444420', color: '#ef4444', icon: Shield },
  [ROLES.TEAM]: { bg: '#4a9fd420', color: '#4a9fd4', icon: UserCheck },
  [ROLES.CLIENT]: { bg: '#10b98120', color: '#10b981', icon: User },
}

// ── Avatar lettre ─────────────────────────────────────────
function Avatar({ name, role, size = 40 }) {
  const { bg, color } = ROLE_COLORS[role] || ROLE_COLORS[ROLES.TEAM]
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: bg, color, border: `2px solid ${color}`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * .4, fontWeight: 700, flexShrink: 0,
    }}>
      {name?.charAt(0)?.toUpperCase() || '?'}
    </div>
  )
}

// ── Modal créer / modifier utilisateur ───────────────────
const EMPTY_USER = {
  name: '', username: '', email: '', password: '',
  role: ROLES.TEAM, clientId: '', avatar: '👤'
}

function UserModal({ user, clients, onSave, onClose }) {
  const isEdit = !!user?.id
  const [form, setForm] = useState(isEdit ? { ...user, password: '' } : EMPTY_USER)
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  const F = (field) => ({
    value: form[field] || '',
    onChange: e => setForm(f => ({ ...f, [field]: e.target.value }))
  })

  const handleSave = async () => {
    if (!form.name.trim()) return toast.warning('Le nom est obligatoire')
    if (!form.email.trim()) return toast.warning("L'email est obligatoire")
    if (!isEdit && !form.password) return toast.warning('Le mot de passe est obligatoire')
    setSaving(true)
    try {
      await onSave(form, isEdit)
      onClose()
    } catch (e) {
      toast.error('Erreur : ' + e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={isEdit ? 'Modifier l\'utilisateur' : 'Nouvel utilisateur'} onClose={onClose}>
      <div className="modal-body">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="form-row">
            <label>Nom complet *</label>
            <input type="text" placeholder="Prénom Nom" {...F('name')} />
          </div>
          <div className="form-row">
            <label>Identifiant</label>
            <input type="text" placeholder="login" {...F('username')} />
          </div>
        </div>
        <div className="form-row">
          <label>Email *</label>
          <input type="email" placeholder="email@exemple.com" {...F('email')} disabled={isEdit} />
        </div>
        {!isEdit && (
          <div className="form-row">
            <label>Mot de passe * (min. 8 caractères)</label>
            <input type="password" placeholder="••••••••" {...F('password')} />
          </div>
        )}
        <div className="form-row">
          <label>Rôle *</label>
          <select {...F('role')}>
            <option value={ROLES.SUPERADMIN}>{ROLE_LABELS[ROLES.SUPERADMIN]}</option>
            <option value={ROLES.TEAM}>{ROLE_LABELS[ROLES.TEAM]}</option>
            <option value={ROLES.CLIENT}>{ROLE_LABELS[ROLES.CLIENT]}</option>
          </select>
        </div>

        {/* Client associé (si rôle = client) */}
        {form.role === ROLES.CLIENT && (
          <div className="form-row">
            <label>Client associé</label>
            <select value={form.clientId || ''} onChange={e => setForm(f => ({ ...f, clientId: e.target.value }))}>
              <option value="">— Aucun —</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        )}

        {isEdit && (
          <div style={{ background: 'rgba(245, 158, 11, .08)', border: '1px solid rgba(245, 158, 11, .25)', borderRadius: 8, padding: 12, fontSize: '.83rem' }}>
            Pour modifier le mot de passe, utilisez la fonction "Réinitialiser" ou le dashboard Supabase.
          </div>
        )}
      </div>
      <div className="modal-footer">
        <button className="btn btn-ghost" onClick={onClose}>Annuler</button>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Enregistrement…' : isEdit ? 'Mettre à jour' : 'Créer l\'utilisateur'}
        </button>
      </div>
    </Modal>
  )
}

// ── Modal réinitialisation mot de passe ──────────────────
function ResetPasswordModal({ user, onClose }) {
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const toast = useToast()

  const handleReset = async () => {
    setLoading(true)
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })
      if (error) throw error
      setSent(true)
      toast.success(`Email de réinitialisation envoyé à ${user.email}`)
    } catch (e) {
      toast.error('Erreur : ' + e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal title="Réinitialiser le mot de passe" onClose={onClose}>
      <div className="modal-body">
        {sent ? (
          <div style={{ textAlign: 'center', padding: 24 }}>
            <div style={{ fontSize: '2rem', marginBottom: 12 }}>✉️</div>
            <p style={{ fontWeight: 600 }}>Email envoyé !</p>
            <p style={{ color: 'var(--muted)', marginTop: 8, fontSize: '.88rem' }}>
              Un lien de réinitialisation a été envoyé à <strong>{user.email}</strong>.
            </p>
          </div>
        ) : (
          <>
            <p>Un email de réinitialisation sera envoyé à :</p>
            <p style={{ fontWeight: 600, color: 'var(--navy)', marginTop: 8 }}>{user.email}</p>
            <p style={{ color: 'var(--muted)', fontSize: '.85rem', marginTop: 12 }}>
              L'utilisateur recevra un lien sécurisé pour définir un nouveau mot de passe.
            </p>
          </>
        )}
      </div>
      <div className="modal-footer">
        <button className="btn btn-ghost" onClick={onClose}>{sent ? 'Fermer' : 'Annuler'}</button>
        {!sent && (
          <button className="btn btn-primary" onClick={handleReset} disabled={loading}>
            <RefreshCw size={15} /> {loading ? 'Envoi…' : 'Envoyer le lien'}
          </button>
        )}
      </div>
    </Modal>
  )
}

// ═══════════════════════════════════════════════════════════
// PAGE PRINCIPALE
// ═══════════════════════════════════════════════════════════
export default function AdminPage() {
  const { createUser, profile: currentUser } = useAuth()
  const toast = useToast()

  const [users, setUsers] = useState([])
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  // Modals
  const [editUser, setEditUser] = useState(null)     // null | {} (new) | user (edit)
  const [resetUser, setResetUser] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)

  async function load() {
    try {
      const [us, cs] = await Promise.all([getUsers(), getClients()])
      setUsers(us)
      setClients(cs)
    } catch (e) {
      toast.error('Erreur chargement des utilisateurs')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = filter === 'all' ? users : users.filter(u => u.role === filter)

  const handleSave = async (form, isEdit) => {
    if (isEdit) {
      // Mise à jour du profil (table utilisateurs uniquement — email non modifiable)
      const { error } = await supabase
        .from('utilisateurs')
        .update({
          name: form.name,
          username: form.username,
          role: form.role,
          client_id: form.clientId || null,
        })
        .eq('id', form.id)
      if (error) throw error
      // Optimistic update — merge changed fields
      setUsers(us => us.map(u => u.id === form.id
        ? { ...u, name: form.name, username: form.username, role: form.role, clientId: form.clientId || null }
        : u
      ))
      toast.success('Utilisateur mis à jour')
    } else {
      // Création complète (Auth + profil)
      await createUser(form.email, form.password, {
        name: form.name,
        username: form.username || form.email.split('@')[0],
        role: form.role,
        clientId: form.clientId || null,
      })
      toast.success(`Utilisateur ${form.name} créé — email de confirmation envoyé`)
      await load()
    }
  }

  const handleDelete = async (user) => {
    try {
      // Note: this only removes the profile row.
      // The Supabase Auth account must be deleted manually via the dashboard
      // or via an admin Edge Function for full cleanup.
      const { error } = await supabase
        .from('utilisateurs')
        .delete()
        .eq('id', user.id)
      if (error) throw error
      setUsers(us => us.filter(u => u.id !== user.id))
      toast.success('Profil supprimé (compte Auth à supprimer manuellement si nécessaire)')
    } catch (e) {
      toast.error('Erreur : ' + e.message)
    } finally {
      setConfirmDelete(null)
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 64 }}>
        <Spinner />
      </div>
    )
  }

  // Compteurs par rôle
  const countByRole = role => users.filter(u => u.role === role).length

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: '1.3rem', fontWeight: 600 }}>Gestion des utilisateurs</h1>
          <p style={{ color: 'var(--muted)', marginTop: 4, fontSize: '.88rem' }}>
            {users.length} utilisateur{users.length !== 1 ? 's' : ''} · Supabase Auth
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditUser({})}>
          <Plus size={16} /> Nouvel utilisateur
        </button>
      </div>

      {/* Statistiques par rôle */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 20 }}>
        {[
          { role: ROLES.SUPERADMIN, label: 'Administrateurs', icon: Shield },
          { role: ROLES.TEAM, label: 'Équipe', icon: UserCheck },
          { role: ROLES.CLIENT, label: 'Portails client', icon: User },
        ].map(({ role, label, icon: Icon }) => {
          const { bg, color } = ROLE_COLORS[role]
          return (
            <div key={role} className="card"
              style={{ display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer' }}
              onClick={() => setFilter(filter === role ? 'all' : role)}>
              <div style={{ width: 48, height: 48, borderRadius: 12, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={22} style={{ color }} />
              </div>
              <div>
                <div style={{ fontSize: '1.6rem', fontWeight: 700, color }}>{countByRole(role)}</div>
                <div style={{ fontSize: '.82rem', color: 'var(--muted)' }}>{label}</div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Filtre */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {[
          { key: 'all', label: 'Tous' },
          { key: ROLES.SUPERADMIN, label: 'Admins' },
          { key: ROLES.TEAM, label: 'Équipe' },
          { key: ROLES.CLIENT, label: 'Clients' },
        ].map(({ key, label }) => (
          <button key={key}
            className={`btn ${filter === key ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setFilter(key)}>
            {label}
          </button>
        ))}
      </div>

      {/* Grille utilisateurs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
        {filtered.map(u => {
          const { bg, color } = ROLE_COLORS[u.role] || ROLE_COLORS[ROLES.TEAM]
          const isMe = u.id === currentUser?.id
          const linkedClient = clients.find(c => c.id === u.clientId)
          return (
            <div key={u.id} className="card" style={{
              display: 'flex', flexDirection: 'column', gap: 12,
              border: isMe ? '2px solid var(--gold)' : '1px solid var(--border)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Avatar name={u.name} role={u.role} size={44} />
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                    {u.name}
                    {isMe && <span style={{ fontSize: '.7rem', background: 'var(--gold)', color: 'white', borderRadius: 4, padding: '1px 6px' }}>vous</span>}
                  </div>
                  <div style={{ fontSize: '.82rem', color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {u.email || u.username}
                  </div>
                </div>
                <span style={{ fontSize: '.75rem', fontWeight: 600, background: bg, color, borderRadius: 6, padding: '3px 8px', whiteSpace: 'nowrap' }}>
                  {ROLE_LABELS[u.role] || u.role}
                </span>
              </div>

              {linkedClient && (
                <div style={{ fontSize: '.82rem', background: 'var(--bg-subtle)', padding: '6px 10px', borderRadius: 6 }}>
                  <span style={{ color: 'var(--muted)' }}>Client : </span>
                  <strong>{linkedClient.name}</strong>
                </div>
              )}

              <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', paddingTop: 4, borderTop: '1px solid var(--border)' }}>
                <button className="btn btn-ghost" title="Réinitialiser le mot de passe"
                  onClick={() => setResetUser(u)}
                  style={{ padding: '6px 10px', fontSize: '.8rem', gap: 6 }}>
                  <RefreshCw size={14} /> Mot de passe
                </button>
                <button className="btn btn-ghost" title="Modifier"
                  onClick={() => setEditUser(u)}
                  style={{ padding: '6px 10px' }}>
                  <Edit size={14} />
                </button>
                {!isMe && (
                  <button className="btn btn-ghost" title="Supprimer"
                    onClick={() => setConfirmDelete(u)}
                    style={{ padding: '6px 10px', color: '#ef4444' }}>
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          )
        })}

        {filtered.length === 0 && (
          <div style={{ gridColumn: '1/-1' }}>
            <div className="empty-state">
              <p>Aucun utilisateur dans cette catégorie.</p>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {editUser !== null && (
        <UserModal
          user={editUser?.id ? editUser : null}
          clients={clients}
          onSave={handleSave}
          onClose={() => setEditUser(null)}
        />
      )}

      {resetUser && (
        <ResetPasswordModal
          user={resetUser}
          onClose={() => setResetUser(null)}
        />
      )}

      {confirmDelete && (
        <Modal title="Supprimer l'utilisateur" onClose={() => setConfirmDelete(null)}>
          <div className="modal-body">
            <p>Voulez-vous supprimer <strong>{confirmDelete.name}</strong> ?</p>
            <p style={{ color: 'var(--muted)', marginTop: 8, fontSize: '.85rem' }}>
              Son profil sera supprimé. Son compte Supabase Auth devra être supprimé manuellement depuis le dashboard Supabase si nécessaire.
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

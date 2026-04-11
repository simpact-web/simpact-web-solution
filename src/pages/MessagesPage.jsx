import { useState, useEffect, useCallback } from 'react'
import { Send, Inbox, SendHorizontal, Circle, Users } from 'lucide-react'
import { getMessages, sendMessage, markMessageRead, getUsers } from '@/services/db'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { formatDateTime, timeAgo } from '@/lib/utils'
import Modal from '@/components/ui/Modal'
import Spinner from '@/components/ui/Spinner'

// ── Fil de messages (thread sélectionné) ─────────────────
function MessageThread({ message, onClose, onReply }) {
  const [replyText, setReplyText] = useState('')
  const [sending, setSending] = useState(false)
  const toast = useToast()
  const { user } = useAuth()

  const handleSend = async () => {
    if (!replyText.trim()) return
    setSending(true)
    try {
      await onReply(replyText.trim())
      setReplyText('')
    } catch (e) {
      toast.error('Erreur envoi : ' + e.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <Modal title={`Message — ${message.subject || '(sans objet)'}`} onClose={onClose}>
      <div className="modal-body">
        {/* Entête */}
        <div style={{
          background: 'var(--bg-subtle)', padding: 12, borderRadius: 8, marginBottom: 16,
          fontSize: '.85rem', lineHeight: 1.7
        }}>
          <div><strong>De :</strong> {message.fromName || message.fromId}</div>
          <div><strong>À :</strong> {message.toName || message.toId}</div>
          <div><strong>Date :</strong> {formatDateTime(message.createdAt)}</div>
        </div>

        {/* Corps du message */}
        <div style={{
          background: 'white', border: '1px solid var(--border)', borderRadius: 8,
          padding: 16, fontSize: '.9rem', lineHeight: 1.7, minHeight: 80, marginBottom: 16,
          whiteSpace: 'pre-wrap'
        }}>
          {message.body || message.content}
        </div>

        {/* Zone de réponse (si on veut) */}
        <div>
          <label style={{ fontSize: '.82rem', fontWeight: 600, color: 'var(--muted)', display: 'block', marginBottom: 6 }}>
            Répondre
          </label>
          <textarea
            value={replyText}
            onChange={e => setReplyText(e.target.value)}
            rows={3}
            placeholder="Votre réponse…"
            style={{ width: '100%', resize: 'vertical' }}
          />
        </div>
      </div>
      <div className="modal-footer">
        <button className="btn btn-ghost" onClick={onClose}>Fermer</button>
        <button className="btn btn-primary" onClick={handleSend} disabled={sending || !replyText.trim()}>
          <Send size={15} /> {sending ? 'Envoi…' : 'Répondre'}
        </button>
      </div>
    </Modal>
  )
}

// ── Modal nouveau message ─────────────────────────────────
function NewMessageModal({ users, initialToId = '', onSend, onClose }) {
  const [form, setForm] = useState({ toId: initialToId, subject: '', body: '' })
  const [sending, setSending] = useState(false)
  const toast = useToast()

  const handleSend = async () => {
    if (!form.toId) {
      toast.warning('Sélectionnez un destinataire')
      return
    }
    if (!form.body.trim()) {
      toast.warning('Le message ne peut pas être vide')
      return
    }
    setSending(true)
    try {
      await onSend(form)
      onClose()
    } catch (e) {
      toast.error('Erreur : ' + e.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <Modal title="Nouveau message" onClose={onClose}>
      <div className="modal-body">
        <div className="form-row">
          <label>Destinataire *</label>
          <select value={form.toId} onChange={e => setForm(f => ({ ...f, toId: e.target.value }))}>
            <option value="">— Choisir un utilisateur —</option>
            {users.map(u => (
              <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
            ))}
          </select>
        </div>
        <div className="form-row">
          <label>Objet</label>
          <input type="text" placeholder="Objet du message"
            value={form.subject}
            onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} />
        </div>
        <div className="form-row">
          <label>Message *</label>
          <textarea rows={5} placeholder="Votre message…"
            value={form.body}
            onChange={e => setForm(f => ({ ...f, body: e.target.value }))} />
        </div>
      </div>
      <div className="modal-footer">
        <button className="btn btn-ghost" onClick={onClose}>Annuler</button>
        <button className="btn btn-primary" onClick={handleSend} disabled={sending}>
          <Send size={15} /> {sending ? 'Envoi…' : 'Envoyer'}
        </button>
      </div>
    </Modal>
  )
}

// ═══════════════════════════════════════════════════════════
// PAGE PRINCIPALE
// ═══════════════════════════════════════════════════════════
export default function MessagesPage() {
  const { user, profile } = useAuth()
  const toast = useToast()
  const userId = profile?.id

  const [tab, setTab] = useState('inbox') // inbox | sent
  const [messages, setMessages] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [showNew, setShowNew] = useState(false)
  const [newToId, setNewToId] = useState('')

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const [msgs, usrs] = await Promise.all([
        getMessages(userId, tab),
        getUsers(),
      ])
      setMessages(msgs)
      setUsers(usrs.filter(u => u.id !== userId))
    } catch (e) {
      toast.error('Erreur chargement des messages')
    } finally {
      setLoading(false)
    }
  }, [userId, tab]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    load()
  }, [load])

  const handleOpen = async (msg) => {
    setSelected(msg)
    // Marquer comme lu
    if (tab === 'inbox' && !msg.read) {
      try {
        await markMessageRead(msg.id)
        setMessages(ms => ms.map(m => m.id === msg.id ? { ...m, read: true } : m))
      } catch {}
    }
  }

  const handleReply = async (text) => {
    if (!selected) return
    const replyTo = selected.fromId === userId ? selected.toId : selected.fromId
    const replyToUser = users.find(u => u.id === replyTo)
    await sendMessage({
      fromId: userId,
      toId: replyTo,
      fromName: profile?.name,
      toName: replyToUser?.name || '',
      subject: `Re: ${selected.subject || ''}`,
      body: text,
    })
    toast.success('Réponse envoyée')
    setSelected(null)
  }

  const handleSend = async (form) => {
    const recipient = users.find(u => String(u.id) === String(form.toId))
    await sendMessage({
      fromId: userId,
      toId: form.toId,
      fromName: profile?.name,
      toName: recipient?.name || '',
      subject: form.subject,
      body: form.body,
    })
    toast.success('Message envoyé')
    // Reload list regardless of current tab so counts stay fresh
    await load()
  }

  const unreadCount = messages.filter(m => !m.read && tab === 'inbox').length

  return (
    <>
      {/* En-tête */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: '1.3rem', fontWeight: 600 }}>Messagerie interne</h1>
          <p style={{ color: 'var(--muted)', marginTop: 4, fontSize: '.88rem' }}>
            Communication entre équipes et clients
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowNew(true)}>
          <Send size={16} /> Nouveau message
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 20 }}>
        {/* ── Sidebar navigation ─── */}
        <div className="card" style={{ padding: 12, height: 'fit-content' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {[
              { key: 'inbox', label: 'Boîte de réception', icon: Inbox, badge: unreadCount },
              { key: 'sent', label: 'Messages envoyés', icon: SendHorizontal },
            ].map(({ key, label, icon: Icon, badge }) => (
              <button key={key}
                className={`btn ${tab === key ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setTab(key)}
                style={{ justifyContent: 'flex-start', gap: 10, padding: '10px 12px' }}>
                <Icon size={16} />
                <span style={{ flex: 1, textAlign: 'left' }}>{label}</span>
                {badge > 0 && (
                  <span style={{
                    background: '#ef4444', color: 'white', borderRadius: '99px',
                    fontSize: '.72rem', fontWeight: 700, padding: '1px 7px', minWidth: 20, textAlign: 'center'
                  }}>{badge}</span>
                )}
              </button>
            ))}
          </div>

          {/* Barre de contacts */}
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: '.75rem', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 8 }}>
              Contacter
            </div>
            {users.slice(0, 8).map(u => (
              <button key={u.id}
                className="btn btn-ghost"
                onClick={() => {
                  setNewToId(String(u.id))
                  setShowNew(true)
                }}
                style={{ justifyContent: 'flex-start', gap: 8, padding: '7px 8px', width: '100%', fontSize: '.83rem' }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%',
                  background: 'var(--navy)', color: 'white',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '.75rem', fontWeight: 700, flexShrink: 0
                }}>
                  {u.name?.charAt(0)?.toUpperCase() || '?'}
                </div>
                <div style={{ overflow: 'hidden' }}>
                  <div style={{ fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{u.name}</div>
                  <div style={{ fontSize: '.72rem', color: 'var(--muted)' }}>{u.role}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* ── Liste des messages ─── */}
        <div className="card" style={{ padding: 0 }}>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}><Spinner /></div>
          ) : messages.length === 0 ? (
            <div className="empty-state" style={{ padding: 48 }}>
              <Inbox size={40} style={{ opacity: .3 }} />
              <p style={{ marginTop: 12, color: 'var(--muted)' }}>
                {tab === 'inbox' ? 'Aucun message reçu.' : 'Aucun message envoyé.'}
              </p>
            </div>
          ) : (
            <div>
              {messages.map(msg => {
                const isUnread = tab === 'inbox' && !msg.read
                return (
                  <div key={msg.id}
                    onClick={() => handleOpen(msg)}
                    style={{
                      padding: '14px 20px',
                      borderBottom: '1px solid var(--border)',
                      cursor: 'pointer',
                      background: isUnread ? 'rgba(13,35,64,.03)' : 'white',
                      display: 'grid',
                      gridTemplateColumns: '16px 1fr auto',
                      gap: 12,
                      alignItems: 'start',
                      transition: 'background .1s',
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-subtle)'}
                    onMouseLeave={e => e.currentTarget.style.background = isUnread ? 'rgba(13,35,64,.03)' : 'white'}>

                    {/* Indicateur non-lu */}
                    <div style={{ paddingTop: 4 }}>
                      {isUnread && <Circle size={8} style={{ fill: 'var(--navy)', color: 'var(--navy)' }} />}
                    </div>

                    {/* Contenu */}
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                        <span style={{ fontWeight: isUnread ? 700 : 500, fontSize: '.9rem' }}>
                          {tab === 'inbox'
                            ? (msg.fromName || msg.fromId || 'Inconnu')
                            : `À : ${msg.toName || msg.toId || 'Inconnu'}`}
                        </span>
                      </div>
                      <div style={{ fontWeight: isUnread ? 600 : 400, fontSize: '.88rem', color: 'var(--text)', marginBottom: 3 }}>
                        {msg.subject || '(sans objet)'}
                      </div>
                      <div style={{
                        fontSize: '.82rem', color: 'var(--muted)',
                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 500
                      }}>
                        {msg.body || msg.content}
                      </div>
                    </div>

                    {/* Date */}
                    <div style={{ fontSize: '.78rem', color: 'var(--muted)', whiteSpace: 'nowrap', paddingTop: 2 }}>
                      {timeAgo(msg.createdAt)}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {selected && (
        <MessageThread
          message={selected}
          onClose={() => setSelected(null)}
          onReply={handleReply}
        />
      )}

      {showNew && (
        <NewMessageModal
          users={users}
          initialToId={newToId}
          onSend={handleSend}
          onClose={() => { setShowNew(false); setNewToId('') }}
        />
      )}
    </>
  )
}

import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  ClipboardList, Calculator, MessageSquare,
  Clock, CheckCircle, Loader, XCircle, ChevronRight
} from 'lucide-react'
import { getOrders } from '@/services/db'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { formatDT, formatDate, timeAgo } from '@/lib/utils'
import {
  ORDER_STATUS, ORDER_STATUS_LABELS, ORDER_STATUS_COLORS, PRODUCT_LABELS
} from '@/constants'
import Spinner from '@/components/ui/Spinner'
import StatusBadge from '@/components/ui/StatusBadge'
import Modal from '@/components/ui/Modal'

// ── Icône selon statut ───────────────────────────────────
function StatusIcon({ status, size = 20 }) {
  const iconProps = { size, strokeWidth: 2 }
  const map = {
    [ORDER_STATUS.RECEIVED]: <Clock {...iconProps} style={{ color: ORDER_STATUS_COLORS.received }} />,
    [ORDER_STATUS.BAT]: <Loader {...iconProps} style={{ color: ORDER_STATUS_COLORS.bat }} />,
    [ORDER_STATUS.PRODUCTION]: <Loader {...iconProps} style={{ color: ORDER_STATUS_COLORS.production }} />,
    [ORDER_STATUS.DONE]: <CheckCircle {...iconProps} style={{ color: ORDER_STATUS_COLORS.done }} />,
    [ORDER_STATUS.CANCELLED]: <XCircle {...iconProps} style={{ color: ORDER_STATUS_COLORS.cancelled }} />,
  }
  return map[status] || null
}

// ── Barre de progression commande ───────────────────────
const STEPS = [
  { key: ORDER_STATUS.RECEIVED, label: 'Reçue' },
  { key: ORDER_STATUS.BAT, label: 'BAT' },
  { key: ORDER_STATUS.PRODUCTION, label: 'Production' },
  { key: ORDER_STATUS.DONE, label: 'Terminée' },
]

function OrderProgress({ status }) {
  const stepIndex = STEPS.findIndex(s => s.key === status)
  const isCancelled = status === ORDER_STATUS.CANCELLED

  if (isCancelled) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#e05050', fontSize: '.82rem' }}>
        <XCircle size={16} /> Commande annulée
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 0 }}>
      {STEPS.map((step, i) => {
        const done = i <= stepIndex
        const active = i === stepIndex
        return (
          <div key={step.key} style={{ display: 'flex', alignItems: 'center', flex: i < STEPS.length - 1 ? 1 : 'none' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%',
                background: done ? ORDER_STATUS_COLORS[step.key] : 'var(--border)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: active ? `0 0 0 4px ${ORDER_STATUS_COLORS[step.key]}28` : 'none',
                transition: 'all .2s',
              }}>
                {done && <CheckCircle size={14} style={{ color: 'white' }} />}
              </div>
              <span style={{
                fontSize: '.68rem', fontWeight: active ? 700 : 400,
                color: done ? ORDER_STATUS_COLORS[step.key] : 'var(--muted)',
                whiteSpace: 'nowrap'
              }}>{step.label}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div style={{
                height: 2, flex: 1, margin: '0 4px', marginBottom: 18,
                background: i < stepIndex ? ORDER_STATUS_COLORS[STEPS[i + 1].key] : 'var(--border)',
                transition: 'background .2s',
              }} />
            )}
          </div>
        )
      })}
    </div>
  )
}

// ── Détail commande (modal) ──────────────────────────────
function OrderDetail({ order, onClose }) {
  return (
    <Modal title={`Commande #${order.id?.slice(0, 8)}`} onClose={onClose}>
      <div className="modal-body">
        {/* Progression */}
        <div style={{ marginBottom: 24 }}>
          <OrderProgress status={order.status} />
        </div>

        {/* Infos */}
        <div style={{
          display: 'grid', gridTemplateColumns: '1fr 1fr',
          gap: 12, marginBottom: 16, fontSize: '.88rem'
        }}>
          <div style={{ background: 'var(--bg-subtle)', padding: 12, borderRadius: 8 }}>
            <div style={{ color: 'var(--muted)', fontSize: '.75rem', textTransform: 'uppercase', marginBottom: 4 }}>Produit</div>
            <div style={{ fontWeight: 600 }}>{PRODUCT_LABELS[order.product] || order.product}</div>
          </div>
          <div style={{ background: 'var(--bg-subtle)', padding: 12, borderRadius: 8 }}>
            <div style={{ color: 'var(--muted)', fontSize: '.75rem', textTransform: 'uppercase', marginBottom: 4 }}>Quantité</div>
            <div style={{ fontWeight: 600 }}>{order.qty?.toLocaleString()} ex.</div>
          </div>
          <div style={{ background: 'var(--bg-subtle)', padding: 12, borderRadius: 8 }}>
            <div style={{ color: 'var(--muted)', fontSize: '.75rem', textTransform: 'uppercase', marginBottom: 4 }}>Montant HT</div>
            <div style={{ fontWeight: 600 }}>{formatDT(order.priceHT)}</div>
          </div>
          <div style={{ background: 'var(--bg-subtle)', padding: 12, borderRadius: 8 }}>
            <div style={{ color: 'var(--muted)', fontSize: '.75rem', textTransform: 'uppercase', marginBottom: 4 }}>Montant TTC</div>
            <div style={{ fontWeight: 600, color: 'var(--gold)' }}>{formatDT(order.priceTTC)}</div>
          </div>
        </div>

        {/* Timeline */}
        {order.timeline && order.timeline.length > 0 && (
          <div>
            <div style={{ fontSize: '.78rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em', color: 'var(--muted)', marginBottom: 10 }}>
              Historique
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[...order.timeline].reverse().map((t, i) => (
                <div key={t.id || i} style={{ display: 'flex', gap: 12, fontSize: '.85rem', alignItems: 'start' }}>
                  <div style={{
                    width: 8, height: 8, borderRadius: '50%', marginTop: 6, flexShrink: 0,
                    background: ORDER_STATUS_COLORS[t.status] || 'var(--muted)'
                  }} />
                  <div style={{ flex: 1 }}>
                    <span style={{ fontWeight: 500 }}>{ORDER_STATUS_LABELS[t.status] || t.status}</span>
                    {t.note && <span style={{ color: 'var(--muted)', marginLeft: 8 }}>— {t.note}</span>}
                  </div>
                  <div style={{ color: 'var(--muted)', fontSize: '.78rem', whiteSpace: 'nowrap' }}>
                    {timeAgo(t.createdAt)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="modal-footer">
        <button className="btn btn-ghost" onClick={onClose}>Fermer</button>
      </div>
    </Modal>
  )
}

// ═══════════════════════════════════════════════════════════
// PAGE PRINCIPALE PORTAIL CLIENT
// ═══════════════════════════════════════════════════════════
export default function PortalPage() {
  const { profile, clientId } = useAuth()
  const toast = useToast()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    ;(async () => {
      if (!clientId) { setLoading(false); return }
      try {
        const data = await getOrders({ clientId })
        setOrders(data)
      } catch (e) {
        toast.error('Erreur chargement des commandes')
      } finally {
        setLoading(false)
      }
    })()
  }, [clientId])

  const inProgress = orders.filter(o =>
    [ORDER_STATUS.RECEIVED, ORDER_STATUS.BAT, ORDER_STATUS.PRODUCTION].includes(o.status)
  )
  const done = orders.filter(o => o.status === ORDER_STATUS.DONE)
  const cancelled = orders.filter(o => o.status === ORDER_STATUS.CANCELLED)

  const filtered = filter === 'all' ? orders
    : filter === 'active' ? inProgress
    : filter === 'done' ? done
    : cancelled

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 64 }}>
        <Spinner />
      </div>
    )
  }

  return (
    <>
      {/* Bienvenue */}
      <div style={{
        background: 'linear-gradient(135deg, var(--navy-deepest), var(--navy))',
        color: 'white', borderRadius: 16, padding: '28px 32px', marginBottom: 24,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center'
      }}>
        <div>
          <div style={{ fontSize: '.85rem', opacity: .75, marginBottom: 6 }}>Portail client</div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>
            Bonjour, {profile?.name || 'Client'}
          </h1>
          <p style={{ marginTop: 8, opacity: .75, fontSize: '.9rem' }}>
            Suivez vos commandes en temps réel et communiquez avec notre équipe.
          </p>
        </div>
        <img
          src="/logo-simpact.png"
          alt="SIMPACT"
          style={{ height: 48, opacity: .9 }}
          onError={e => e.target.style.display = 'none'}
        />
      </div>

      {/* Raccourcis */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 24 }}>
        {[
          {
            to: '/portal',
            icon: ClipboardList,
            label: 'Mes commandes',
            sub: `${orders.length} commande${orders.length !== 1 ? 's' : ''}`,
            color: '#4a9fd4',
          },
          {
            to: '/portal/quote',
            icon: Calculator,
            label: 'Demander un devis',
            sub: 'Configurateur en ligne',
            color: 'var(--gold)',
          },
          {
            to: '/portal/messages',
            icon: MessageSquare,
            label: 'Contacter l\'équipe',
            sub: 'Messagerie sécurisée',
            color: '#10b981',
          },
        ].map(({ to, icon: Icon, label, sub, color }) => (
          <Link key={to} to={to} style={{ textDecoration: 'none' }}>
            <div className="card" style={{
              cursor: 'pointer', transition: 'box-shadow .15s, transform .1s',
              display: 'flex', alignItems: 'center', gap: 14,
            }}
              onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,.12)'; e.currentTarget.style.transform = 'translateY(-2px)' }}
              onMouseLeave={e => { e.currentTarget.style.boxShadow = ''; e.currentTarget.style.transform = '' }}>
              <div style={{
                width: 48, height: 48, borderRadius: 12,
                background: `${color}18`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0
              }}>
                <Icon size={22} style={{ color }} />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: '.95rem', color: 'var(--text)' }}>{label}</div>
                <div style={{ color: 'var(--muted)', fontSize: '.82rem', marginTop: 2 }}>{sub}</div>
              </div>
              <ChevronRight size={16} style={{ color: 'var(--muted)', marginLeft: 'auto' }} />
            </div>
          </Link>
        ))}
      </div>

      {/* Section commandes en cours */}
      {inProgress.length > 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 16 }}>
            Commandes en cours ({inProgress.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {inProgress.map(order => (
              <div key={order.id} style={{
                border: '1px solid var(--border)', borderRadius: 10, padding: 16,
                cursor: 'pointer', transition: 'background .1s',
              }}
                onClick={() => setSelectedOrder(order)}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-subtle)'}
                onMouseLeave={e => e.currentTarget.style.background = 'white'}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '.95rem' }}>
                      {PRODUCT_LABELS[order.product] || order.product}
                    </div>
                    <div style={{ color: 'var(--muted)', fontSize: '.82rem', marginTop: 2 }}>
                      {order.qty?.toLocaleString()} ex. · {formatDT(order.priceTTC)} TTC
                      <span style={{ marginLeft: 8 }}>· {timeAgo(order.createdAt)}</span>
                    </div>
                  </div>
                  <StatusBadge status={order.status} />
                </div>
                <OrderProgress status={order.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Historique */}
      <div className="card" style={{ padding: 0 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Historique des commandes</h3>
          <div style={{ display: 'flex', gap: 6 }}>
            {[
              { key: 'all', label: 'Tout' },
              { key: 'active', label: 'En cours' },
              { key: 'done', label: 'Terminées' },
              { key: 'cancelled', label: 'Annulées' },
            ].map(({ key, label }) => (
              <button key={key}
                className={`btn ${filter === key ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setFilter(key)}
                style={{ padding: '5px 12px', fontSize: '.8rem' }}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state" style={{ padding: 40 }}>
            <ClipboardList size={36} style={{ opacity: .25 }} />
            <p style={{ marginTop: 10, color: 'var(--muted)' }}>Aucune commande dans cette catégorie.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Produit</th>
                  <th>Quantité</th>
                  <th>Montant TTC</th>
                  <th>Date</th>
                  <th>Statut</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(order => (
                  <tr key={order.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedOrder(order)}>
                    <td style={{ color: 'var(--muted)', fontSize: '.78rem', fontFamily: 'monospace' }}>
                      #{order.id?.slice(0, 6)}
                    </td>
                    <td style={{ fontWeight: 500 }}>
                      {PRODUCT_LABELS[order.product] || order.product}
                    </td>
                    <td>{order.qty?.toLocaleString()} ex.</td>
                    <td style={{ fontWeight: 600, color: 'var(--gold)' }}>{formatDT(order.priceTTC)}</td>
                    <td style={{ color: 'var(--muted)' }}>{formatDate(order.createdAt)}</td>
                    <td><StatusBadge status={order.status} /></td>
                    <td>
                      <ChevronRight size={16} style={{ color: 'var(--muted)' }} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal détail commande */}
      {selectedOrder && (
        <OrderDetail
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
        />
      )}
    </>
  )
}

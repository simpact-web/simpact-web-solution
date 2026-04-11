import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/contexts/ToastContext'
import { getDashboardStats, getOrders } from '@/services/db'
import { formatDT, timeAgo } from '@/lib/utils'
import { ORDER_STATUS } from '@/constants'
import KpiCard from '@/components/ui/KpiCard'
import StatusBadge from '@/components/ui/StatusBadge'
import Spinner from '@/components/ui/Spinner'
import {
  ClipboardList, DollarSign, Users, AlertTriangle,
} from 'lucide-react'

export default function DashboardPage() {
  const [stats, setStats] = useState(null)
  const [recentOrders, setRecentOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [s, orders] = await Promise.all([
          getDashboardStats(),
          getOrders({ limit: 8 }),
        ])
        if (!cancelled) {
          setStats(s)
          setRecentOrders(orders)
        }
      } catch (err) {
        if (!cancelled) toast.error('Erreur chargement du tableau de bord')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="empty-state">
        <Spinner size={40} />
        <p className="mt-16">Chargement du tableau de bord...</p>
      </div>
    )
  }

  return (
    <>
      {/* Salutation */}
      <div className="mb-24">
        <h1 style={{ fontSize: '1.4rem', fontWeight: 600 }}>
          Bonjour {user?.name} !
        </h1>
        <p className="text-muted" style={{ marginTop: 4 }}>
          Voici un résumé de l'activité SIMPACT
        </p>
      </div>

      {/* KPIs */}
      <div className="kpi-grid">
        <KpiCard
          icon={<ClipboardList size={24} />}
          value={stats?.ordersThisMonth || 0}
          label="Commandes ce mois"
          color="blue"
        />
        <KpiCard
          icon={<DollarSign size={24} />}
          value={formatDT(stats?.revenueThisMonth || 0)}
          label="Chiffre d'affaires"
          color="green"
        />
        <KpiCard
          icon={<Users size={24} />}
          value={stats?.totalClients || 0}
          label="Clients actifs"
          color="gold"
        />
        <KpiCard
          icon={<AlertTriangle size={24} />}
          value={stats?.stockAlerts || 0}
          label="Alertes stock"
          color={stats?.stockAlerts > 0 ? 'red' : 'green'}
        />
      </div>

      {/* Commandes en cours */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Commandes récentes</h3>
          <button className="btn btn-outline btn-sm" onClick={() => navigate('/orders')}>
            Voir tout
          </button>
        </div>

        {recentOrders.length === 0 ? (
          <div className="empty-state">
            <h3>Aucune commande</h3>
            <p>Les commandes apparaîtront ici</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Client</th>
                  <th>Produit</th>
                  <th>Montant</th>
                  <th>Statut</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map(order => (
                  <tr
                    key={order.id}
                    style={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/orders?id=${order.id}`)}
                  >
                    <td className="mono" style={{ fontSize: '0.8rem' }}>
                      {order.id}
                    </td>
                    <td>{order.clientName}</td>
                    <td>{order.product}</td>
                    <td className="mono">{formatDT(order.priceTTC)}</td>
                    <td><StatusBadge status={order.status} /></td>
                    <td className="text-muted">{timeAgo(order.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}

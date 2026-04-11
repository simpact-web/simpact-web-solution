import { useState, useEffect } from 'react'
import { TrendingUp, DollarSign, ShoppingBag, Users, BarChart3 } from 'lucide-react'
import { getReportingData } from '@/services/db'
import { useToast } from '@/contexts/ToastContext'
import { formatDT } from '@/lib/utils'
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS, PRODUCT_LABELS } from '@/constants'
import KpiCard from '@/components/ui/KpiCard'
import Spinner from '@/components/ui/Spinner'

// ── Graphique barres CSS ─────────────────────────────────
function BarChart({ data, valueKey = 'revenue', labelKey = 'label', color = 'var(--navy)', height = 160, formatValue }) {
  const max = Math.max(...data.map(d => d[valueKey]), 1)
  const fmt = formatValue || (v => v)
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height, width: '100%' }}>
      {data.map((d, i) => {
        const pct = (d[valueKey] / max) * 100
        return (
          <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%' }}>
            <div style={{
              width: '100%', height: `${pct}%`,
              background: `linear-gradient(180deg, ${color}, ${color}aa)`,
              borderRadius: '4px 4px 0 0',
              minHeight: pct > 0 ? 4 : 0,
              transition: 'height .3s ease',
              position: 'relative',
              cursor: 'pointer',
            }}
              title={`${d[labelKey]} : ${fmt(d[valueKey])}`}>
              {pct > 20 && (
                <div style={{
                  position: 'absolute', top: 4, width: '100%', textAlign: 'center',
                  fontSize: '.65rem', color: 'white', fontWeight: 600
                }}>
                  {fmt(d[valueKey])}
                </div>
              )}
            </div>
            <div style={{ fontSize: '.7rem', color: 'var(--muted)', marginTop: 4, textAlign: 'center', whiteSpace: 'nowrap' }}>
              {d[labelKey]}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── Graphique donut CSS ─────────────────────────────────
function DonutChart({ segments, size = 120 }) {
  const total = segments.reduce((s, seg) => s + seg.value, 0)
  if (total === 0) return <div style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)', fontSize: '.8rem' }}>Aucune donnée</div>

  let acc = 0
  const cx = size / 2, cy = size / 2, r = size * 0.4, ir = size * 0.25
  const paths = segments.map((seg, i) => {
    const pct = seg.value / total
    const startAngle = acc * 2 * Math.PI - Math.PI / 2
    acc += pct
    const endAngle = acc * 2 * Math.PI - Math.PI / 2
    const x1 = cx + r * Math.cos(startAngle), y1 = cy + r * Math.sin(startAngle)
    const x2 = cx + r * Math.cos(endAngle), y2 = cy + r * Math.sin(endAngle)
    const xi1 = cx + ir * Math.cos(startAngle), yi1 = cy + ir * Math.sin(startAngle)
    const xi2 = cx + ir * Math.cos(endAngle), yi2 = cy + ir * Math.sin(endAngle)
    const large = pct > 0.5 ? 1 : 0
    const d = `M ${xi1} ${yi1} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} L ${xi2} ${yi2} A ${ir} ${ir} 0 ${large} 0 ${xi1} ${yi1} Z`
    return { d, color: seg.color, label: seg.label, value: seg.value, pct }
  })

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {paths.map((p, i) => (
        <path key={i} d={p.d} fill={p.color}>
          <title>{p.label} : {p.value} ({Math.round(p.pct * 100)}%)</title>
        </path>
      ))}
      <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" fontSize="12" fontWeight="700" fill="var(--navy)">
        {total}
      </text>
      <text x={cx} y={cy + 12} textAnchor="middle" dominantBaseline="middle" fontSize="7" fill="var(--muted)">
        commandes
      </text>
    </svg>
  )
}

// ── Barre horizontale ─────────────────────────────────────
function HBar({ label, value, max, color = 'var(--gold)', formatValue }) {
  const pct = max > 0 ? (value / max) * 100 : 0
  const fmt = formatValue || (v => v)
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.82rem', marginBottom: 3 }}>
        <span style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '60%' }}>{label}</span>
        <span style={{ color: 'var(--muted)' }}>{fmt(value)}</span>
      </div>
      <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{
          height: '100%', width: `${pct}%`, background: color,
          borderRadius: 3, transition: 'width .4s ease',
        }} />
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════
// PAGE PRINCIPALE
// ═══════════════════════════════════════════════════════════
export default function ReportingPage() {
  const toast = useToast()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState('revenue') // revenue | count

  useEffect(() => {
    ;(async () => {
      try {
        setData(await getReportingData())
      } catch (e) {
        toast.error('Erreur chargement des données')
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 64 }}>
        <Spinner />
      </div>
    )
  }

  if (!data) return null

  const { months, byProduct, byStatus, topClients, totalRevenue, totalHT, orders } = data
  const totalOrders = orders.length
  const doneOrders = orders.filter(o => o.status === 'done').length
  const thisMonth = months[months.length - 1]
  const lastMonth = months[months.length - 2]
  const revGrowth = lastMonth?.revenue > 0
    ? ((thisMonth.revenue - lastMonth.revenue) / lastMonth.revenue * 100).toFixed(1)
    : null

  // Segments donut statuts
  const statusSegments = Object.entries(byStatus).map(([s, count]) => ({
    label: ORDER_STATUS_LABELS[s] || s,
    value: count,
    color: ORDER_STATUS_COLORS[s] || '#ccc',
  }))

  // Top produits
  const maxProductRevenue = Math.max(...Object.values(byProduct).map(p => p.revenue), 1)

  return (
    <>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: '1.3rem', fontWeight: 600 }}>Reporting & Analytics</h1>
        <p style={{ color: 'var(--muted)', marginTop: 4, fontSize: '.88rem' }}>
          Vue d'ensemble de l'activité SIMPACT
        </p>
      </div>

      {/* KPIs */}
      <div className="kpi-grid" style={{ marginBottom: 20 }}>
        <KpiCard
          label="CA total TTC"
          value={formatDT(totalRevenue)}
          icon={<DollarSign size={24} />}
          color="gold"
        />
        <KpiCard
          label="CA ce mois (TTC)"
          value={formatDT(thisMonth.revenue)}
          icon={<TrendingUp size={24} />}
          color={revGrowth !== null && Number(revGrowth) >= 0 ? 'green' : 'red'}
          sub={revGrowth !== null ? `${Number(revGrowth) >= 0 ? '+' : ''}${revGrowth}% vs mois dernier` : ''}
        />
        <KpiCard
          label="Commandes totales"
          value={totalOrders}
          icon={<ShoppingBag size={24} />}
          color="navy"
        />
        <KpiCard
          label="Commandes terminées"
          value={doneOrders}
          icon={<BarChart3 size={24} />}
          color="green"
          sub={totalOrders > 0 ? `${Math.round((doneOrders / totalOrders) * 100)}% du total` : ''}
        />
      </div>

      {/* Graphiques principaux */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        {/* CA mensuel */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Évolution mensuelle</h3>
            <div style={{ display: 'flex', gap: 6 }}>
              {[{ key: 'revenue', label: 'CA' }, { key: 'count', label: 'Nb' }].map(({ key, label }) => (
                <button key={key}
                  className={`btn ${period === key ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setPeriod(key)}
                  style={{ padding: '4px 10px', fontSize: '.78rem' }}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <BarChart
            data={months}
            valueKey={period}
            labelKey="label"
            color="var(--navy)"
            height={160}
            formatValue={period === 'revenue' ? v => `${Math.round(v / 1000)}k` : v => String(v)}
          />
        </div>

        {/* Répartition par statut */}
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 16 }}>
            Répartition par statut
          </h3>
          <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
            <DonutChart segments={statusSegments} size={140} />
            <div style={{ flex: 1 }}>
              {statusSegments.map((s, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, fontSize: '.85rem' }}>
                  <div style={{ width: 10, height: 10, borderRadius: 2, background: s.color, flexShrink: 0 }} />
                  <span style={{ flex: 1 }}>{s.label}</span>
                  <span style={{ fontWeight: 600 }}>{s.value}</span>
                  <span style={{ color: 'var(--muted)', fontSize: '.75rem' }}>
                    ({Math.round(s.value / totalOrders * 100)}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Top produits */}
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 16 }}>
            Produits — CA par type
          </h3>
          {Object.entries(byProduct)
            .sort((a, b) => b[1].revenue - a[1].revenue)
            .map(([id, d]) => (
              <HBar
                key={id}
                label={PRODUCT_LABELS[id] || id}
                value={d.revenue}
                max={maxProductRevenue}
                color="var(--gold)"
                formatValue={v => formatDT(v)}
              />
            ))}
          {Object.keys(byProduct).length === 0 && (
            <div className="empty-state"><p>Pas encore de données.</p></div>
          )}
        </div>

        {/* Top clients */}
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 16 }}>
            Top clients — CA TTC
          </h3>
          {topClients.length === 0 ? (
            <div className="empty-state"><p>Pas encore de données.</p></div>
          ) : (
            <>
              {topClients.map((c, i) => (
                <div key={c.name} style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.85rem', marginBottom: 3 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{
                        width: 22, height: 22, borderRadius: '50%',
                        background: i === 0 ? 'var(--gold)' : 'var(--navy)',
                        color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '.68rem', fontWeight: 700, flexShrink: 0
                      }}>{i + 1}</span>
                      <span style={{ fontWeight: 500 }}>{c.name}</span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 600 }}>{formatDT(c.revenue)}</div>
                      <div style={{ fontSize: '.72rem', color: 'var(--muted)' }}>{c.count} cmd</div>
                    </div>
                  </div>
                  <div style={{ height: 5, background: 'var(--border)', borderRadius: 3 }}>
                    <div style={{
                      height: '100%',
                      width: `${(c.revenue / topClients[0].revenue) * 100}%`,
                      background: i === 0 ? 'var(--gold)' : 'var(--navy)',
                      borderRadius: 3, transition: 'width .4s',
                    }} />
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>

      {/* Tableau récapitulatif mensuel */}
      <div className="card" style={{ marginTop: 20 }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 16 }}>
          Récapitulatif par mois
        </h3>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Mois</th>
                <th style={{ textAlign: 'right' }}>Commandes</th>
                <th style={{ textAlign: 'right' }}>CA TTC</th>
                <th style={{ textAlign: 'right' }}>Moy. / commande</th>
                <th>Activité</th>
              </tr>
            </thead>
            <tbody>
              {[...months].reverse().map((m, i) => {
                const avg = m.count > 0 ? m.revenue / m.count : 0
                const maxRev = Math.max(...months.map(x => x.revenue), 1)
                return (
                  <tr key={m.key}>
                    <td style={{ fontWeight: 500 }}>{m.label}</td>
                    <td style={{ textAlign: 'right' }}>{m.count}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--gold)' }}>{formatDT(m.revenue)}</td>
                    <td style={{ textAlign: 'right', color: 'var(--muted)' }}>{avg > 0 ? formatDT(avg) : '—'}</td>
                    <td style={{ width: 120 }}>
                      <div style={{ height: 8, background: 'var(--border)', borderRadius: 4 }}>
                        <div style={{
                          height: '100%', borderRadius: 4,
                          width: `${(m.revenue / maxRev) * 100}%`,
                          background: i === 0 ? 'var(--navy)' : 'var(--navy)88'
                        }} />
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

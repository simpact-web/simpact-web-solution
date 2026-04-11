export default function KpiCard({ icon, value, label, color = 'blue' }) {
  return (
    <div className="kpi-card">
      <div className={`kpi-icon ${color}`}>
        {icon}
      </div>
      <div>
        <div className="kpi-value">{value}</div>
        <div className="kpi-label">{label}</div>
      </div>
    </div>
  )
}

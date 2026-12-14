import Icon from './Icon'

function StatCard({ label, value, detail, icon, tone, trend }) {
  return (
    <article className={`stat-card stat-${tone}`}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <span className="stat-icon"><Icon name={icon} size={19} /></span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-detail">{trend && <span className="detail-dot" />} {detail}</div>
    </article>
  )
}

export default StatCard

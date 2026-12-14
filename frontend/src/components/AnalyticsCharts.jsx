import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

const statusColors = {
  Pending: '#e2a565',
  'In Progress': '#76a8eb',
  Completed: '#66c99d',
}

function ChartEmpty({ message }) {
  return <div className="chart-empty">{message}</div>
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="chart-tooltip">
      {label && <strong>{label}</strong>}
      {payload.map((item) => (
        <div key={item.dataKey || item.name} style={{ color: item.color || item.payload?.color }}>
          <span>{item.name || item.payload?.status}</span>
          <b>{item.value}</b>
        </div>
      ))}
    </div>
  )
}

function AnalyticsCharts({ stats }) {
  const statuses = (stats.statusDistribution || []).filter(({ count }) => count > 0)
  const categoryStats = stats.categoryStats || []
  const weekly = stats.weeklyProductivity || []

  return (
    <section className="analytics-grid" aria-label="Preparation analytics">
      <article className="panel analytics-panel">
        <div className="panel-heading">
          <div><h2>Task status</h2><p>How your plan is progressing</p></div>
          <span className="chart-label">DISTRIBUTION</span>
        </div>
        {statuses.length ? (
          <>
            <div className="donut-wrap">
              <ResponsiveContainer width="100%" height={196}>
                <PieChart>
                  <Pie data={statuses} dataKey="count" nameKey="status" innerRadius={58} outerRadius={78} paddingAngle={4} stroke="none">
                    {statuses.map((entry) => <Cell key={entry.status} fill={statusColors[entry.status]} />)}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="donut-center"><strong>{stats.total}</strong><span>tasks</span></div>
            </div>
            <div className="chart-legend">
              {(stats.statusDistribution || []).map(({ status, count }) => (
                <span key={status}><i style={{ background: statusColors[status] }} />{status}<b>{count}</b></span>
              ))}
            </div>
          </>
        ) : <ChartEmpty message="Add your first task to see your progress here." />}
      </article>

      <article className="panel analytics-panel">
        <div className="panel-heading">
          <div><h2>Progress by category</h2><p>All tasks compared with completed</p></div>
          <span className="chart-label">CATEGORIES</span>
        </div>
        {categoryStats.some(({ total }) => total > 0) ? (
          <div className="bar-chart-wrap">
            <ResponsiveContainer width="100%" height={244}>
              <BarChart data={categoryStats} margin={{ top: 16, right: 4, left: -20, bottom: 0 }} barGap={5}>
                <CartesianGrid stroke="rgba(226,224,245,.07)" vertical={false} />
                <XAxis dataKey="category" tick={{ fill: '#9290a6', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#77768b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,.025)' }} />
                <Bar dataKey="total" name="Total" fill="#53477a" radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Bar dataKey="completed" name="Completed" fill="#9b7cf2" radius={[4, 4, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : <ChartEmpty message="Create a task to start a category comparison." />}
        <div className="chart-legend chart-legend-inline"><span><i className="legend-total" />Total</span><span><i className="legend-complete" />Completed</span></div>
      </article>

      <article className="panel analytics-panel weekly-panel">
        <div className="panel-heading">
          <div><h2>Weekly momentum</h2><p>Tasks completed over the last 7 days</p></div>
          <span className="chart-label">LAST 7 DAYS</span>
        </div>
        {weekly.some(({ completed }) => completed > 0) ? (
          <div className="bar-chart-wrap">
            <ResponsiveContainer width="100%" height={244}>
              <BarChart data={weekly} margin={{ top: 16, right: 6, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="rgba(226,224,245,.07)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#9290a6', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#77768b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,.025)' }} />
                <Bar dataKey="completed" name="Completed" fill="#81cba7" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : <ChartEmpty message="Completion activity will appear here as you finish tasks." />}
      </article>
    </section>
  )
}

export default AnalyticsCharts

import Icon from './Icon'

function formatDeadline(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'
  return new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' }).format(date)
}

function DeadlinePanel({ stats }) {
  const deadlines = stats.upcomingDeadlines || []

  return (
    <section className="panel deadline-panel">
      <div className="panel-heading">
        <div><h2>Deadline watch</h2><p>Stay ahead of what’s coming up</p></div>
        <span className="deadline-count">{stats.dueToday || 0} today</span>
      </div>
      {(stats.overdue || 0) > 0 && (
        <div className="overdue-banner">
          <Icon name="clock" size={16} />
          <span><strong>{stats.overdue} overdue</strong><small>Incomplete tasks past their due date</small></span>
        </div>
      )}
      {deadlines.length ? (
        <div className="deadline-list">
          {deadlines.map((task) => {
            const due = new Date(task.dueDate)
            const isToday = due.toISOString().slice(0, 10) === stats.today
            return (
              <div className="deadline-item" key={task._id}>
                <span className={`deadline-date-marker ${isToday ? 'today' : ''}`}><Icon name="calendar" size={15} /></span>
                <div className="deadline-copy"><strong>{task.title}</strong><span>{task.category} <i>·</i> {task.priority} priority</span></div>
                <time className={isToday ? 'deadline-today' : ''} dateTime={due.toISOString()}>{isToday ? 'Today' : formatDeadline(task.dueDate)}</time>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="deadline-empty">
          <span><Icon name="check" size={17} /></span>
          <p>Nothing due soon. You have room to focus.</p>
        </div>
      )}
    </section>
  )
}

export default DeadlinePanel

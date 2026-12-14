import { useState } from 'react'
import Icon from './Icon'

function formatDueDate(value) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date)
}

function TaskRow({ task, onEdit, onDelete, onStatusChange, today, categoryColors }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const dueDate = formatDueDate(task.dueDate)
  const isOverdue = task.status !== 'Completed' && task.dueDate && String(task.dueDate).slice(0, 10) < today
  const categoryColor = categoryColors[task.category]
  const categoryStyle = categoryColor
    ? { color: categoryColor, borderColor: `${categoryColor}44`, backgroundColor: `${categoryColor}18` }
    : undefined

  function confirmDelete() {
    setMenuOpen(false)
    if (window.confirm(`Delete "${task.title}"? This can't be undone.`)) {
      onDelete(task)
    }
  }

  return (
    <article className="task-row">
      <button
        type="button"
        className={`task-check ${task.status === 'Completed' ? 'checked' : ''}`}
        aria-label={task.status === 'Completed' ? `Mark ${task.title} as pending` : `Mark ${task.title} as completed`}
        onClick={() => onStatusChange(task, task.status === 'Completed' ? 'Pending' : 'Completed')}
      >
        {task.status === 'Completed' && <Icon name="check" size={14} strokeWidth={2.2} />}
      </button>
      <div className="task-main">
        <h3 className={task.status === 'Completed' ? 'task-title completed-title' : 'task-title'}>{task.title}</h3>
        {task.description && <p className="task-description">{task.description}</p>}
        <div className="task-mobile-meta">
          <span className={`category-pill category-${task.category.toLowerCase().replace(/\s+/g, '-')}`} style={categoryStyle}>{task.category}</span>
          <span className={`priority-pill priority-${task.priority.toLowerCase()}`}>{task.priority}</span>
          {dueDate && <span className={`due-date ${isOverdue ? 'overdue-text' : ''}`}><Icon name="calendar" size={13} /> {isOverdue ? 'Overdue · ' : ''}{dueDate}</span>}
        </div>
      </div>
      <span className={`task-category category-pill category-${task.category.toLowerCase().replace(/\s+/g, '-')}`} style={categoryStyle}>{task.category}</span>
      <span className={`task-priority priority-pill priority-${task.priority.toLowerCase()}`}>{task.priority}</span>
      <label className="status-select-label">
        <span className="sr-only">Status for {task.title}</span>
        <select
          className={`status-select status-${task.status.toLowerCase().replace(/\s+/g, '-')}`}
          value={task.status}
          onChange={(event) => onStatusChange(task, event.target.value)}
        >
          <option>Pending</option>
          <option>In Progress</option>
          <option>Completed</option>
        </select>
      </label>
      <div className={`task-due ${!dueDate ? 'no-date' : ''}`}>
        {dueDate ? <><Icon name="calendar" size={14} /> {isOverdue && <span className="overdue-label">OVERDUE</span>} {dueDate}</> : <span>—</span>}
      </div>
      <div className="task-actions">
        <button className="icon-button row-action" type="button" aria-label={`Edit ${task.title}`} onClick={() => onEdit(task)}>
          <Icon name="edit" size={16} />
        </button>
        <div className="menu-wrap">
          <button className="icon-button row-action" type="button" aria-label={`More actions for ${task.title}`} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
            <Icon name="more" size={17} />
          </button>
          {menuOpen && (
            <>
              <button className="menu-dismiss" aria-label="Close actions menu" onClick={() => setMenuOpen(false)} />
              <div className="row-menu">
                <button type="button" onClick={() => { setMenuOpen(false); onEdit(task) }}><Icon name="edit" size={15} /> Edit task</button>
                <button type="button" className="delete-action" onClick={confirmDelete}><Icon name="trash" size={15} /> Delete task</button>
              </div>
            </>
          )}
        </div>
      </div>
    </article>
  )
}

function TaskList({ tasks, loading, onEdit, onDelete, onStatusChange, onCreate, today, categories }) {
  if (loading) {
    return <div className="task-state"><span className="spinner" /><p>Loading your tasks…</p></div>
  }

  if (!tasks.length) {
    return (
      <div className="task-state empty-state">
        <span className="empty-icon"><Icon name="book" size={22} /></span>
        <h3>No tasks found</h3>
        <p>Try adjusting your filters, or add a new task to get moving.</p>
        <button className="button button-primary" type="button" onClick={onCreate}><Icon name="plus" size={16} /> Add a task</button>
      </div>
    )
  }

  const categoryColors = Object.fromEntries(categories.map(({ name, color }) => [name, color]))

  return (
    <div className="task-list">
      <div className="task-list-head">
        <span aria-hidden="true" />
        <span>TASK</span>
        <span>CATEGORY</span>
        <span>PRIORITY</span>
        <span>STATUS</span>
        <span>DUE DATE</span>
        <span aria-label="Actions" />
      </div>
      {tasks.map((task) => (
        <TaskRow
          key={task._id}
          task={task}
          onEdit={onEdit}
          onDelete={onDelete}
          onStatusChange={onStatusChange}
          today={today}
          categoryColors={categoryColors}
        />
      ))}
    </div>
  )
}

export default TaskList

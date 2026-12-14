import { useState } from 'react'
import Icon from './Icon'

const priorities = ['Low', 'Medium', 'High']
const statuses = ['Pending', 'In Progress', 'Completed']

function dateInputValue(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

function TaskForm({ task, categories, onClose, onSave, saving }) {
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    category: task?.category || categories[0]?.name || '',
    priority: task?.priority || 'Medium',
    status: task?.status || 'Pending',
    dueDate: dateInputValue(task?.dueDate),
  })
  const [validationError, setValidationError] = useState('')

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
    setValidationError('')
  }

  async function submit(event) {
    event.preventDefault()
    if (!form.title.trim()) {
      setValidationError('Add a title for this task.')
      return
    }
    if (form.title.trim().length > 200) {
      setValidationError('Task titles must be 200 characters or fewer.')
      return
    }

    await onSave({
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      priority: form.priority,
      status: form.status,
      dueDate: form.dueDate || null,
    })
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !saving) onClose()
    }}>
      <section
        className="task-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-form-title"
      >
        <div className="modal-heading">
          <div>
            <span className="eyebrow">{task ? 'REFINE YOUR PLAN' : 'MAKE A PLAN'}</span>
            <h2 id="task-form-title">{task ? 'Edit task' : 'New task'}</h2>
          </div>
          <button className="icon-button" type="button" aria-label="Close dialog" onClick={onClose} disabled={saving}>
            <Icon name="close" />
          </button>
        </div>
        <form onSubmit={submit}>
          <label className="field-label" htmlFor="task-title">Task name <span>*</span></label>
          <input
            id="task-title"
            className="form-control"
            name="title"
            value={form.title}
            onChange={updateField}
            maxLength="200"
            placeholder="e.g. Solve 3 array problems"
            autoFocus
          />
          <label className="field-label" htmlFor="task-description">Description <span className="optional">OPTIONAL</span></label>
          <textarea
            id="task-description"
            className="form-control description-field"
            name="description"
            value={form.description}
            onChange={updateField}
            maxLength="2000"
            placeholder="Add a few details to help you get started..."
            rows="3"
          />
          <div className="form-grid">
            <div>
              <label className="field-label" htmlFor="task-category">Category</label>
              <select id="task-category" className="form-control" name="category" value={form.category} onChange={updateField} required disabled={!categories.length}>
                {categories.map((category) => <option key={category._id} value={category.name}>{category.name}</option>)}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="task-priority">Priority</label>
              <select id="task-priority" className="form-control" name="priority" value={form.priority} onChange={updateField}>
                {priorities.map((priority) => <option key={priority}>{priority}</option>)}
              </select>
            </div>
          </div>
          <div className="form-grid">
            <div>
              <label className="field-label" htmlFor="task-status">Status</label>
              <select id="task-status" className="form-control" name="status" value={form.status} onChange={updateField}>
                {statuses.map((status) => <option key={status}>{status}</option>)}
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="task-due-date">Due date <span className="optional">OPTIONAL</span></label>
              <input id="task-due-date" className="form-control" name="dueDate" type="date" value={form.dueDate} onChange={updateField} />
            </div>
          </div>
          {validationError && <p className="form-error" role="alert">{validationError}</p>}
          <div className="modal-actions">
            <button type="button" className="button button-quiet" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="button button-primary" disabled={saving}>
              {saving ? 'Saving…' : task ? 'Save changes' : 'Create task'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default TaskForm

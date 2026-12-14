import { useCallback, useEffect, useState } from 'react'
import { categoryApi } from '../services/api'
import Icon from '../components/Icon'

function ManageCategoriesPage() {
  const [categories, setCategories] = useState([])
  const [name, setName] = useState('')
  const [color, setColor] = useState('#8b75db')
  const [editing, setEditing] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadCategories = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setCategories(await categoryApi.list())
    } catch (requestError) {
      setError(requestError.message || 'Could not load categories.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    categoryApi.list()
      .then((result) => {
        if (active) setCategories(result)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Could not load categories.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [])

  function resetForm() {
    setName('')
    setColor('#8b75db')
    setEditing(null)
  }

  function startEdit(category) {
    setEditing(category)
    setName(category.name)
    setColor(category.color)
    setNotice('')
  }

  async function submit(event) {
    event.preventDefault()
    if (!name.trim()) {
      setError('Enter a category name.')
      return
    }

    setSaving(true)
    setError('')
    try {
      if (editing) {
        await categoryApi.update(editing._id, { name: name.trim(), color })
        setNotice(`“${name.trim()}” has been updated.`)
      } else {
        await categoryApi.create({ name: name.trim(), color })
        setNotice(`“${name.trim()}” is ready for your tasks.`)
      }
      resetForm()
      await loadCategories()
    } catch (requestError) {
      setError(requestError.message || 'Could not save this category.')
    } finally {
      setSaving(false)
    }
  }

  async function remove(category) {
    if (!window.confirm(`Delete the “${category.name}” category?`)) return
    setError('')
    setNotice('')
    try {
      await categoryApi.remove(category._id)
      setNotice(`“${category.name}” was deleted.`)
      await loadCategories()
    } catch (requestError) {
      setError(requestError.message || 'Could not delete this category.')
    }
  }

  return (
    <div className="category-page">
      <header className="category-page-heading">
        <div>
          <span className="eyebrow">MAKE IT YOURS</span>
          <h1>Manage categories</h1>
          <p>Organize your preparation around the skills that matter to you.</p>
        </div>
      </header>

      {error && <div className="category-message error-banner" role="alert"><span className="error-symbol">!</span><div><strong>Category update needs attention</strong><span>{error}</span></div></div>}
      {notice && <div className="category-message success-banner" role="status"><span>✓</span>{notice}</div>}

      <div className="category-manage-grid">
        <section className="panel category-form-panel">
          <div className="panel-heading">
            <div><h2>{editing ? 'Edit category' : 'Create a category'}</h2><p>{editing ? 'Renaming also updates linked tasks.' : 'Add a focus area to your preparation plan.'}</p></div>
            <span className="category-form-icon"><Icon name={editing ? 'edit' : 'plus'} size={18} /></span>
          </div>
          <form onSubmit={submit}>
            <label className="field-label" htmlFor="category-name">Category name</label>
            <input id="category-name" className="form-control" value={name} onChange={(event) => setName(event.target.value)} maxLength="50" placeholder="e.g. System Design" />
            <label className="field-label" htmlFor="category-color">Category color</label>
            <div className="color-control">
              <input id="category-color" type="color" value={color} onChange={(event) => setColor(event.target.value)} aria-label="Choose category color" />
              <span>{color.toUpperCase()}</span>
            </div>
            <div className="category-form-actions">
              {editing && <button className="button button-quiet" type="button" onClick={resetForm}>Cancel</button>}
              <button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create category'}</button>
            </div>
          </form>
          <p className="category-help">Names must be unique. Categories used by existing tasks can’t be deleted.</p>
        </section>

        <section className="panel managed-categories-panel">
          <div className="panel-heading">
            <div><h2>Your categories</h2><p>Choose a color and keep your focus areas current.</p></div>
            <span className="task-count">{loading ? '…' : categories.length}</span>
          </div>
          {loading ? <div className="task-state"><span className="spinner" /><p>Loading categories…</p></div> : categories.length ? (
            <div className="managed-category-list">
              {categories.map((category) => (
                <article className="managed-category" key={category._id}>
                  <span className="managed-color" style={{ backgroundColor: category.color }} />
                  <div className="managed-category-copy"><strong>{category.name}</strong><span>{category.color.toUpperCase()}</span></div>
                  <button className="icon-button" type="button" aria-label={`Edit ${category.name}`} onClick={() => startEdit(category)}><Icon name="edit" size={16} /></button>
                  <button className="icon-button category-delete" type="button" aria-label={`Delete ${category.name}`} onClick={() => remove(category)}><Icon name="trash" size={16} /></button>
                </article>
              ))}
            </div>
          ) : <div className="task-state"><p>No categories found.</p></div>}
        </section>
      </div>
    </div>
  )
}

export default ManageCategoriesPage

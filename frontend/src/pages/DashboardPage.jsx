import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { categoryApi, taskApi } from '../services/api'
import CategoryProgress from '../components/CategoryProgress'
import DeadlinePanel from '../components/DeadlinePanel'
import Icon from '../components/Icon'
import StatCard from '../components/StatCard'
import TaskForm from '../components/TaskForm'
import TaskList from '../components/TaskList'

const AnalyticsCharts = lazy(() => import('../components/AnalyticsCharts'))

const emptyStats = {
  total: 0,
  pending: 0,
  inProgress: 0,
  completed: 0,
  completionPercentage: 0,
  categoryStats: [],
}

const initialFilters = { search: '', category: '', priority: '', status: '', sort: 'createdAt', order: 'desc' }

function DashboardPage({ activeView, onViewChange }) {
  const [tasks, setTasks] = useState([])
  const [categories, setCategories] = useState([])
  const [stats, setStats] = useState(emptyStats)
  const [filters, setFilters] = useState(initialFilters)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(null)
  const [formTask, setFormTask] = useState(undefined)
  const [saving, setSaving] = useState(false)

  const refresh = useCallback(async (nextFilters = filters) => {
    setLoading(true)
    setError('')
    try {
      const [nextTasks, nextStats, nextCategories] = await Promise.all([
        taskApi.list(nextFilters),
        taskApi.stats(),
        categoryApi.list(),
      ])
      setTasks(nextTasks)
      setStats(nextStats)
      setCategories(nextCategories)
    } catch (requestError) {
      setError(requestError.message || 'Unable to load CareerSync data.')
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    const timer = window.setTimeout(() => refresh(), filters.search ? 250 : 0)
    return () => window.clearTimeout(timer)
  }, [filters, refresh])

  useEffect(() => {
    if (!notice) return undefined
    const timer = window.setTimeout(() => setNotice(null), 4200)
    return () => window.clearTimeout(timer)
  }, [notice])

  const visibleTasks = tasks

  function updateFilter(event) {
    const { name, value } = event.target
    setFilters((current) => ({ ...current, [name]: value }))
  }

  function resetFilters() {
    setFilters(initialFilters)
  }

  async function saveTask(taskData) {
    setSaving(true)
    try {
      if (formTask?._id) {
        await taskApi.update(formTask._id, taskData)
        setNotice({ type: 'success', message: 'Task updated successfully.' })
      } else {
        await taskApi.create(taskData)
        setNotice({ type: 'success', message: 'New task added to your plan.' })
      }
      setFormTask(undefined)
      await refresh()
    } catch (requestError) {
      setNotice({ type: 'error', message: requestError.message || 'Could not save your task.' })
    } finally {
      setSaving(false)
    }
  }

  async function deleteTask(task) {
    try {
      await taskApi.remove(task._id)
      setNotice({ type: 'success', message: 'Task deleted.' })
      await refresh()
    } catch (requestError) {
      setNotice({ type: 'error', message: requestError.message || 'Could not delete your task.' })
    }
  }

  async function changeStatus(task, status) {
    try {
      await taskApi.update(task._id, { status })
      setNotice({ type: 'success', message: `Task marked ${status.toLowerCase()}.` })
      await refresh()
    } catch (requestError) {
      setNotice({ type: 'error', message: requestError.message || 'Could not update task status.' })
    }
  }

  async function editTask(task) {
    try {
      setFormTask(await taskApi.get(task._id))
    } catch (requestError) {
      setNotice({ type: 'error', message: requestError.message || 'Could not load this task.' })
    }
  }

  function openCreateForm() {
    setFormTask(null)
  }

  const activeFilterCount = Object.entries(filters).filter(([key, value]) => !['search', 'sort', 'order'].includes(key) && value).length
  const [currentDate] = useState(() => new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date()))
  const [todayDateKey] = useState(() => new Date().toISOString().slice(0, 10))

  return (
    <>
      <header className="topbar">
        <div className="breadcrumbs"><span>Workspace</span><Icon name="chevron" size={14} /><strong>{activeView}</strong></div>
        <div className="topbar-right">
          <span className="date-stamp"><Icon name="calendar" size={15} /> {currentDate}</span>
          <span className="topbar-avatar" aria-label="CareerSync workspace">CS</span>
        </div>
      </header>

      <div className="dashboard-content">
        <section className="welcome-row">
          <div>
            <span className="eyebrow">YOUR PREPARATION, IN FOCUS</span>
            <h1>{activeView === 'My tasks' ? 'Your tasks' : 'Good things take practice.'}</h1>
            <p className="welcome-subtitle">
              {activeView === 'My tasks'
                ? 'Keep your next steps clear, and your momentum steady.'
                : 'A little progress today is a big win for tomorrow.'}
            </p>
          </div>
          <button className="button button-primary new-task-button" onClick={openCreateForm}>
            <Icon name="plus" size={17} /> New task
          </button>
        </section>

        {error && (
          <div className="error-banner" role="alert">
            <span className="error-symbol">!</span>
            <div><strong>Couldn’t load your dashboard</strong><span>{error}</span></div>
            <button className="button button-quiet" type="button" onClick={() => refresh()}>Try again</button>
          </div>
        )}

        <section className="stats-grid" aria-label="Task statistics">
          <StatCard label="Total tasks" value={stats.total} detail="In your preparation plan" icon="book" tone="violet" />
          <StatCard label="Pending" value={stats.pending} detail="Ready when you are" icon="calendar" tone="orange" />
          <StatCard label="In progress" value={stats.inProgress} detail="Keep the momentum" icon="clock" tone="blue" trend />
          <StatCard label="Completed" value={stats.completed} detail="Steps behind you" icon="check" tone="green" trend />
          <article className="stat-card stat-progress">
            <div className="stat-top"><span className="stat-label">Overall progress</span><span className="stat-icon"><Icon name="chart" size={19} /></span></div>
            <div className="stat-value">{stats.completionPercentage}<span className="value-suffix">%</span></div>
            <div className="progress-track"><span className="progress-fill violet" style={{ width: `${stats.completionPercentage}%` }} /></div>
            <div className="stat-detail">You’re building consistency</div>
          </article>
          <StatCard label="Overdue" value={stats.overdue || 0} detail="Incomplete past deadlines" icon="clock" tone="pink" />
        </section>

        <div className="overview-grid">
          <CategoryProgress stats={stats.categoryStats} />
          <section className="panel focus-panel">
            <div className="focus-orbit orbit-one" /><div className="focus-orbit orbit-two" />
            <div className="focus-content">
              <span className="focus-icon"><Icon name="spark" size={19} /></span>
              <span className="eyebrow">A GENTLE REMINDER</span>
              <h2>Progress over<br />perfection.</h2>
              <p>Every problem you solve and concept you learn brings you closer to where you want to be.</p>
              <button className="text-button" type="button" onClick={() => onViewChange('My tasks')}>Keep going <Icon name="arrow" size={16} /></button>
            </div>
            <div className="focus-decoration" aria-hidden="true"><span>✦</span><span>✧</span><span>·</span></div>
          </section>
        </div>

        <Suspense fallback={<div className="analytics-loading">Preparing your analytics…</div>}>
          <AnalyticsCharts stats={stats} />
        </Suspense>
        <DeadlinePanel stats={stats} />

        <section className="panel tasks-panel" id="my-tasks">
          <div className="panel-heading tasks-heading">
            <div>
              <div className="title-with-count"><h2>{activeView === 'My tasks' ? 'Your tasks' : 'Your task list'}</h2><span className="task-count">{loading ? '…' : tasks.length}</span></div>
              <p>One focused step at a time</p>
            </div>
            <button className="button button-outline" onClick={openCreateForm}><Icon name="plus" size={16} /> Add task</button>
          </div>

          <div className="filter-toolbar">
            <label className="search-field">
              <Icon name="search" size={17} />
              <span className="sr-only">Search tasks by title or description</span>
              <input name="search" value={filters.search} onChange={updateFilter} placeholder="Search tasks..." />
              {filters.search && <button type="button" className="clear-search" onClick={() => setFilters((current) => ({ ...current, search: '' }))} aria-label="Clear search"><Icon name="close" size={14} /></button>}
            </label>
            <div className="filter-controls">
              <label className="filter-select"><span className="sr-only">Filter by category</span><select name="category" value={filters.category} onChange={updateFilter}><option value="">All categories</option>{categories.map(({ _id, name }) => <option key={_id} value={name}>{name}</option>)}</select></label>
              <label className="filter-select"><span className="sr-only">Filter by priority</span><select name="priority" value={filters.priority} onChange={updateFilter}><option value="">All priorities</option>{['Low', 'Medium', 'High'].map((value) => <option key={value}>{value}</option>)}</select></label>
              <label className="filter-select"><span className="sr-only">Filter by status</span><select name="status" value={filters.status} onChange={updateFilter}><option value="">All statuses</option>{['Pending', 'In Progress', 'Completed'].map((value) => <option key={value}>{value}</option>)}</select></label>
              <label className="filter-select sort-select"><span className="sr-only">Sort tasks</span><select value={`${filters.sort}:${filters.order}`} onChange={(event) => {
                const [sort, order] = event.target.value.split(':')
                setFilters((current) => ({ ...current, sort, order }))
              }}>
                <option value="createdAt:desc">Newest first</option>
                <option value="createdAt:asc">Oldest first</option>
                <option value="dueDate:asc">Due date</option>
                <option value="priority:desc">Priority: high first</option>
              </select></label>
              {activeFilterCount > 0 && <button className="reset-filters" type="button" onClick={resetFilters}><Icon name="filter" size={15} /> Reset</button>}
            </div>
          </div>

          <TaskList
            tasks={visibleTasks}
            loading={loading}
            onEdit={editTask}
            onDelete={deleteTask}
            onStatusChange={changeStatus}
            onCreate={openCreateForm}
            today={todayDateKey}
            categories={categories}
          />
          {!loading && visibleTasks.length > 0 && (
            <div className="list-footer">
              <span>Showing <strong>{visibleTasks.length}</strong> {visibleTasks.length === 1 ? 'task' : 'tasks'}</span>
              <span><span className="footer-dot" /> Synced with your workspace</span>
            </div>
          )}
        </section>

        <footer className="dashboard-footer"><span>Made for your next chapter.</span><span>Careersync <b>·</b> Keep showing up</span></footer>
      </div>

      {formTask !== undefined && (
        <TaskForm
          key={formTask?._id || 'new'}
          task={formTask}
          categories={categories}
          saving={saving}
          onClose={() => !saving && setFormTask(undefined)}
          onSave={saveTask}
        />
      )}
      {notice && (
        <div className={`toast toast-${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>
          <span className="toast-mark">{notice.type === 'success' ? '✓' : '!'}</span>
          {notice.message}
          <button type="button" className="toast-close" aria-label="Dismiss notification" onClick={() => setNotice(null)}><Icon name="close" size={15} /></button>
        </div>
      )}
    </>
  )
}

export default DashboardPage

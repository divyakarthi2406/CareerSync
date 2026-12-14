import { useState } from 'react'
import DashboardPage from './pages/DashboardPage'
import ManageCategoriesPage from './pages/ManageCategoriesPage'
import Icon from './components/Icon'
import './App.css'

function App() {
  const [activeView, setActiveView] = useState('Overview')

  function showOverview() {
    setActiveView('Overview')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function showTasks() {
    setActiveView('My tasks')
    document.getElementById('my-tasks')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#overview" onClick={(event) => {
          event.preventDefault()
          showOverview()
        }}>
          <span className="brand-mark" aria-hidden="true">C</span>
          <span>career<span className="brand-light">sync</span></span>
        </a>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          <button
            className={`nav-link ${activeView === 'Overview' ? 'active' : ''}`}
            onClick={showOverview}
          >
            <span className="nav-icon"><Icon name="chart" size={17} /></span> Overview
          </button>
          <button
            className={`nav-link ${activeView === 'My tasks' ? 'active' : ''}`}
            onClick={showTasks}
          >
            <span className="nav-icon"><Icon name="book" size={17} /></span> My tasks
          </button>
          <button
            className={`nav-link ${activeView === 'Manage categories' ? 'active' : ''}`}
            onClick={() => setActiveView('Manage categories')}
          >
            <span className="nav-icon"><Icon name="filter" size={17} /></span> Manage categories
          </button>
        </nav>

        <div className="sidebar-spacer" />
        <div className="sidebar-note">
          <span className="note-icon" aria-hidden="true">✦</span>
          <p>Small steps every day lead to big outcomes.</p>
        </div>
        <div className="profile">
          <div className="avatar" aria-hidden="true">CS</div>
          <div className="profile-copy"><strong>Your workspace</strong><span>Career preparation</span></div>
          <span className="profile-dots" aria-hidden="true">•••</span>
        </div>
      </aside>

      <main className="main-content" id="overview">
        {activeView === 'Manage categories'
          ? <ManageCategoriesPage />
          : <DashboardPage activeView={activeView} onViewChange={setActiveView} />}
      </main>
    </div>
  )
}

export default App

import { useState } from 'react'
import DashboardPage from './pages/DashboardPage'
import './App.css'

function App() {
  const [activeView, setActiveView] = useState('Overview')

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#overview" onClick={() => setActiveView('Overview')}>
          <span className="brand-mark" aria-hidden="true">C</span>
          <span>career<span className="brand-light">sync</span></span>
        </a>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          <button
            className={`nav-link ${activeView === 'Overview' ? 'active' : ''}`}
            onClick={() => setActiveView('Overview')}
          >
            <span className="nav-icon" aria-hidden="true">⌂</span> Overview
          </button>
          <button
            className={`nav-link ${activeView === 'My tasks' ? 'active' : ''}`}
            onClick={() => setActiveView('My tasks')}
          >
            <span className="nav-icon" aria-hidden="true">▤</span> My tasks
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
        <DashboardPage
          activeView={activeView}
          onViewChange={setActiveView}
        />
      </main>
    </div>
  )
}

export default App

import { NavLink, useLocation } from 'react-router-dom'

const IconGrid = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
    <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
  </svg>
)

const IconKanban = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <rect x="2" y="3" width="6" height="15" rx="1.5"/>
    <rect x="10" y="3" width="6" height="10" rx="1.5"/>
    <rect x="18" y="3" width="4" height="12" rx="1.5"/>
  </svg>
)

const IconDeals = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>
)

const IconSettings = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3"/>
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14"/>
    <path d="M12 2v2M12 20v2M2 12h2M20 12h2"/>
  </svg>
)

export default function Sidebar() {
  const location = useLocation()
  const dealsActive = location.pathname.startsWith('/deals')
  const pipelineActive = location.pathname.startsWith('/pipeline')

  return (
    <nav className="sidebar">
      <NavLink to="/pipeline" className={`sidebar-icon${pipelineActive ? ' active' : ''}`} title="Pipeline">
        <IconGrid />
      </NavLink>
      <NavLink to="/pipeline" className={`sidebar-icon${pipelineActive ? ' active' : ''}`} title="Pipeline">
        <IconKanban />
      </NavLink>
      <NavLink to="/deals" className={`sidebar-icon${dealsActive ? ' active' : ''}`} title="Deals">
        <IconDeals />
      </NavLink>
      <div style={{ marginTop: 'auto' }}>
        <span className="sidebar-icon" title="Settings">
          <IconSettings />
        </span>
      </div>
    </nav>
  )
}

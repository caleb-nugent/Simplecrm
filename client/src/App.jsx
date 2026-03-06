import { Routes, Route, Navigate } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import ContactList from './components/ContactList'
import ContactDetail from './components/ContactDetail'
import Pipeline from './components/Pipeline'

export default function App() {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Navigate to="/deals" replace />} />
          <Route path="/pipeline" element={<Pipeline />} />
          <Route path="/deals" element={<ContactList />} />
          <Route path="/deals/:id" element={<ContactDetail />} />
          {/* legacy redirects */}
          <Route path="/contacts" element={<Navigate to="/deals" replace />} />
          <Route path="/contacts/:id" element={<Navigate to="/deals" replace />} />
        </Routes>
      </main>
    </div>
  )
}

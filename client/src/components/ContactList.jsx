import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import ContactModal from './ContactModal'

function StatusBadge({ status }) {
  const map = {
    'Lead': 'badge badge-lead',
    'Warm Lead': 'badge badge-warm-lead',
    'Proposal': 'badge badge-proposal',
    'Active': 'badge badge-active',
    'Dormant': 'badge badge-dormant',
  }
  return <span className={map[status] || 'badge badge-dormant'}>{status}</span>
}

function formatDate(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
}

export default function ContactList() {
  const [contacts, setContacts] = useState([])
  const [showModal, setShowModal] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    fetch('/api/contacts')
      .then(r => r.json())
      .then(setContacts)
  }, [])

  function handleCreated(contact) {
    setContacts(prev => [contact, ...prev])
    setShowModal(false)
  }

  return (
    <>
      <div className="page-header">
        <div className="page-title">
          <h1>Deals</h1>
          <p>Manage your agency deals</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          Add Deal
        </button>
      </div>

      <div className="contact-table-wrap">
        {contacts.length === 0 ? (
          <div className="empty-state">No deals yet. Add your first deal.</div>
        ) : (
          <table className="contact-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Company</th>
                <th>Status</th>
                <th>Last Contacted</th>
              </tr>
            </thead>
            <tbody>
              {contacts.map(c => (
                <tr
                  key={c.id}
                  className="clickable-row"
                  onClick={() => navigate(`/deals/${c.id}`)}
                >
                  <td className="name">{c.name}</td>
                  <td className="company">{c.company || '—'}</td>
                  <td><StatusBadge status={c.status} /></td>
                  <td className="date-text">{formatDate(c.last_contacted)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <ContactModal
          onClose={() => setShowModal(false)}
          onSave={handleCreated}
        />
      )}
    </>
  )
}

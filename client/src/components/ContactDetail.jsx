import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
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
  const d = new Date(dateStr + (dateStr.includes('T') ? '' : 'T00:00:00'))
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
}

export default function ContactDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [contact, setContact] = useState(null)
  const [showEdit, setShowEdit] = useState(false)
  const [editingNotes, setEditingNotes] = useState(false)
  const [notesVal, setNotesVal] = useState('')
  const [tagInput, setTagInput] = useState('')
  const [activityInput, setActivityInput] = useState('')

  useEffect(() => {
    fetch(`/api/contacts/${id}`)
      .then(r => r.json())
      .then(data => {
        setContact(data)
        setNotesVal(data.notes || '')
      })
  }, [id])

  if (!contact) return <div className="empty-state">Loading...</div>

  async function handleDelete() {
    if (!confirm(`Delete ${contact.name}? This cannot be undone.`)) return
    await fetch(`/api/contacts/${id}`, { method: 'DELETE' })
    navigate('/deals')
  }

  async function saveNotes() {
    const res = await fetch(`/api/contacts/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes: notesVal }),
    })
    const updated = await res.json()
    setContact(prev => ({ ...prev, notes: updated.notes, activity: updated.activity }))
    setEditingNotes(false)
  }

  async function addTag(e) {
    e.preventDefault()
    if (!tagInput.trim()) return
    const res = await fetch(`/api/contacts/${id}/tags`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: tagInput.trim() }),
    })
    const tags = await res.json()
    setContact(prev => ({ ...prev, tags }))
    setTagInput('')
  }

  async function removeTag(tag) {
    const res = await fetch(`/api/contacts/${id}/tags/${encodeURIComponent(tag)}`, { method: 'DELETE' })
    const tags = await res.json()
    setContact(prev => ({ ...prev, tags }))
  }

  async function addActivity(e) {
    e.preventDefault()
    if (!activityInput.trim()) return
    const res = await fetch(`/api/contacts/${id}/activity`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: activityInput.trim() }),
    })
    const activity = await res.json()
    const today = new Date().toISOString().split('T')[0]
    setContact(prev => ({ ...prev, activity, last_contacted: today }))
    setActivityInput('')
  }

  return (
    <>
      <Link to="/deals" className="back-link">
        ← Back to Deals
      </Link>

      <div className="detail-header">
        <div className="detail-title">
          <h1>{contact.name}</h1>
          <div className="company-sub">{contact.company}</div>
          <StatusBadge status={contact.status} />
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary btn-sm" onClick={() => setShowEdit(true)}>Edit</button>
          <button className="btn btn-danger btn-sm" onClick={handleDelete}>Delete</button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-left">
          {/* Notes */}
          <div className="card">
            <h2>Notes</h2>
            {editingNotes ? (
              <>
                <textarea
                  className="notes-textarea"
                  value={notesVal}
                  onChange={e => setNotesVal(e.target.value)}
                  autoFocus
                />
                <div className="notes-edit-row">
                  <button className="btn btn-secondary btn-sm" onClick={() => { setEditingNotes(false); setNotesVal(contact.notes || '') }}>
                    Cancel
                  </button>
                  <button className="btn btn-primary btn-sm" onClick={saveNotes}>Save</button>
                </div>
              </>
            ) : (
              <p
                className="notes-text"
                style={{ cursor: 'text', minHeight: 40 }}
                onClick={() => setEditingNotes(true)}
                title="Click to edit"
              >
                {contact.notes || <span style={{ color: '#bbb' }}>Click to add notes…</span>}
              </p>
            )}
          </div>

          {/* Activity Feed */}
          <div className="card">
            <h2>Activity Feed</h2>
            <ul className="activity-list">
              {contact.activity && contact.activity.length > 0 ? (
                contact.activity.map(a => (
                  <li key={a.id} className="activity-item">
                    <div className="activity-action">{a.action}</div>
                    <div className="activity-date">{formatDate(a.created_at)}</div>
                  </li>
                ))
              ) : (
                <li className="activity-item" style={{ color: '#bbb', fontSize: 14 }}>No activity yet.</li>
              )}
            </ul>
            <form className="activity-add-row" onSubmit={addActivity}>
              <input
                type="text"
                placeholder="Log an activity…"
                value={activityInput}
                onChange={e => setActivityInput(e.target.value)}
              />
              <button type="submit" className="btn btn-secondary btn-sm">Add</button>
            </form>
          </div>
        </div>

        <div className="detail-right">
          {/* Contact Info */}
          <div className="card">
            <h2>Contact Information</h2>
            <div className="info-row">
              <div className="info-label">Email</div>
              <div className="info-value">{contact.email || '—'}</div>
            </div>
            <div className="info-row">
              <div className="info-label">Phone</div>
              <div className="info-value">{contact.phone || '—'}</div>
            </div>
            <div className="info-row">
              <div className="info-label">Last Contact</div>
              <div className="info-value">{formatDate(contact.last_contacted)}</div>
            </div>
          </div>

          {/* Tags */}
          <div className="card">
            <h2>Tags</h2>
            <div className="tags-list">
              {contact.tags && contact.tags.length > 0 ? (
                contact.tags.map(tag => (
                  <span key={tag} className="tag">
                    {tag}
                    <button className="tag-remove" onClick={() => removeTag(tag)} title="Remove tag">×</button>
                  </span>
                ))
              ) : (
                <span style={{ color: '#bbb', fontSize: 13 }}>No tags yet.</span>
              )}
            </div>
            <form className="tag-add-row" onSubmit={addTag}>
              <input
                type="text"
                placeholder="Add a tag…"
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
              />
              <button type="submit" className="btn btn-secondary btn-sm">Add</button>
            </form>
          </div>
        </div>
      </div>

      {showEdit && (
        <ContactModal
          contact={contact}
          onClose={() => setShowEdit(false)}
          onSave={updated => {
            setContact(prev => ({ ...prev, ...updated }))
            setNotesVal(updated.notes || '')
            setShowEdit(false)
          }}
        />
      )}
    </>
  )
}

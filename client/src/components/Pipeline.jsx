import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import ContactModal from './ContactModal'

const STAGES = ['Lead', 'Warm Lead', 'Proposal', 'Active', 'Dormant']

const STAGE_META = {
  'Lead':      { color: '#4299e1', bg: '#ebf8ff' },
  'Warm Lead': { color: '#dd6b20', bg: '#fffaf0' },
  'Proposal':  { color: '#805ad5', bg: '#faf5ff' },
  'Active':    { color: '#38a169', bg: '#f0fff4' },
  'Dormant':   { color: '#718096', bg: '#f7fafc' },
}

function formatDate(dateStr) {
  if (!dateStr) return null
  const d = new Date(dateStr + (dateStr.includes('T') ? '' : 'T00:00:00'))
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function Pipeline() {
  const [deals, setDeals] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [dragOverStage, setDragOverStage] = useState(null)
  const draggedId = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    fetch('/api/contacts')
      .then(r => r.json())
      .then(setDeals)
  }, [])

  function handleCreated(deal) {
    setDeals(prev => [deal, ...prev])
    setShowModal(false)
  }

  // Drag handlers
  function onDragStart(e, deal) {
    draggedId.current = deal.id
    e.dataTransfer.effectAllowed = 'move'
    // Slight delay so the card isn't hidden before ghost renders
    setTimeout(() => {
      setDeals(prev => prev.map(d => d.id === deal.id ? { ...d, _dragging: true } : d))
    }, 0)
  }

  function onDragEnd() {
    draggedId.current = null
    setDragOverStage(null)
    setDeals(prev => prev.map(d => ({ ...d, _dragging: false })))
  }

  function onDragOver(e, stage) {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDragOverStage(stage)
  }

  function onDragLeave(e) {
    // Only clear when leaving the column entirely, not a child element
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setDragOverStage(null)
    }
  }

  function onDrop(e, stage) {
    e.preventDefault()
    setDragOverStage(null)
    const id = draggedId.current
    if (!id) return

    const deal = deals.find(d => d.id === id)
    if (!deal || deal.status === stage) return

    const prevStatus = deal.status

    // Optimistic update
    setDeals(prev => prev.map(d =>
      d.id === id ? { ...d, status: stage, _dragging: false } : d
    ))

    fetch(`/api/contacts/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: stage }),
    }).catch(() => {
      // Revert on failure
      setDeals(prev => prev.map(d => d.id === id ? { ...d, status: prevStatus } : d))
    })
  }

  // Group deals by stage
  const knownSet = new Set(STAGES)
  const grouped = {}
  STAGES.forEach(s => { grouped[s] = [] })

  deals.forEach(d => {
    if (knownSet.has(d.status)) {
      grouped[d.status].push(d)
    } else {
      if (!grouped[d.status]) grouped[d.status] = []
      grouped[d.status].push(d)
    }
  })

  const allStages = [...STAGES, ...Object.keys(grouped).filter(s => !knownSet.has(s))]

  return (
    <>
      <div className="page-header">
        <div className="page-title">
          <h1>Pipeline</h1>
          <p>Track deals by stage</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          Add Deal
        </button>
      </div>

      <div className="kanban-board">
        {allStages.map(stage => {
          const meta = STAGE_META[stage] || { color: '#a0aec0', bg: '#f7fafc' }
          const stageDeals = grouped[stage] || []
          const isOver = dragOverStage === stage
          return (
            <div
              key={stage}
              className={`kanban-column${isOver ? ' drag-over' : ''}`}
              style={isOver ? { background: meta.bg } : {}}
              onDragOver={e => onDragOver(e, stage)}
              onDragLeave={onDragLeave}
              onDrop={e => onDrop(e, stage)}
            >
              <div className="kanban-col-header">
                <span className="kanban-col-dot" style={{ background: meta.color }} />
                <span className="kanban-col-name">{stage}</span>
                <span className="kanban-col-count">{stageDeals.length}</span>
              </div>
              <div className="kanban-cards">
                {stageDeals.length === 0 && !isOver ? (
                  <div className="kanban-empty">Drop here</div>
                ) : (
                  stageDeals.map(deal => (
                    <div
                      key={deal.id}
                      className={`kanban-card${deal._dragging ? ' dragging' : ''}`}
                      style={{ borderLeftColor: meta.color }}
                      draggable
                      onDragStart={e => onDragStart(e, deal)}
                      onDragEnd={onDragEnd}
                      onClick={() => navigate(`/deals/${deal.id}`)}
                    >
                      <div className="kanban-card-name">{deal.name}</div>
                      {deal.company && (
                        <div className="kanban-card-company">{deal.company}</div>
                      )}
                      {deal.last_contacted && (
                        <div className="kanban-card-date">{formatDate(deal.last_contacted)}</div>
                      )}
                    </div>
                  ))
                )}
                {isOver && (
                  <div className="kanban-drop-indicator" style={{ borderColor: meta.color }} />
                )}
              </div>
            </div>
          )
        })}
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

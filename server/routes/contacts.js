const express = require('express')
const router = express.Router()
const { client } = require('../db')

// libsql rows are array-like objects; spread to plain object for safe JSON serialization
const row = r => ({ ...r })

// GET all contacts
router.get('/', async (req, res) => {
  try {
    const { rows } = await client.execute('SELECT * FROM contacts ORDER BY created_at DESC')
    res.json(rows.map(row))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// GET single contact with tags and activity
router.get('/:id', async (req, res) => {
  try {
    const { rows: contacts } = await client.execute({ sql: 'SELECT * FROM contacts WHERE id = ?', args: [req.params.id] })
    if (!contacts.length) return res.status(404).json({ error: 'Not found' })

    const { rows: tags } = await client.execute({ sql: 'SELECT name FROM tags WHERE contact_id = ? ORDER BY id ASC', args: [req.params.id] })
    const { rows: activity } = await client.execute({ sql: 'SELECT * FROM activity_log WHERE contact_id = ? ORDER BY created_at DESC', args: [req.params.id] })

    res.json({ ...row(contacts[0]), tags: tags.map(t => t.name), activity: activity.map(row) })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST create contact
router.post('/', async (req, res) => {
  try {
    const { name, company, email, phone, status, notes, last_contacted } = req.body
    if (!name) return res.status(400).json({ error: 'Name is required' })

    const result = await client.execute({
      sql: `INSERT INTO contacts (name, company, email, phone, status, notes, last_contacted)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [name, company || '', email || '', phone || '', status || 'Active', notes || '', last_contacted || null],
    })
    const cid = Number(result.lastInsertRowid)

    await client.execute({ sql: 'INSERT INTO activity_log (contact_id, action) VALUES (?, ?)', args: [cid, 'Contact added'] })

    const { rows: contacts } = await client.execute({ sql: 'SELECT * FROM contacts WHERE id = ?', args: [cid] })
    const { rows: activity } = await client.execute({ sql: 'SELECT * FROM activity_log WHERE contact_id = ? ORDER BY created_at DESC', args: [cid] })

    res.status(201).json({ ...row(contacts[0]), tags: [], activity: activity.map(row) })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// PUT update contact
router.put('/:id', async (req, res) => {
  try {
    const { name, company, email, phone, status, notes, last_contacted } = req.body
    const { rows: existing } = await client.execute({ sql: 'SELECT * FROM contacts WHERE id = ?', args: [req.params.id] })
    if (!existing.length) return res.status(404).json({ error: 'Not found' })

    const e = existing[0]
    await client.execute({
      sql: `UPDATE contacts SET name=?, company=?, email=?, phone=?, status=?, notes=?, last_contacted=? WHERE id=?`,
      args: [
        name ?? e.name,
        company ?? e.company,
        email ?? e.email,
        phone ?? e.phone,
        status ?? e.status,
        notes ?? e.notes,
        last_contacted ?? e.last_contacted,
        req.params.id,
      ],
    })

    await client.execute({ sql: 'INSERT INTO activity_log (contact_id, action) VALUES (?, ?)', args: [req.params.id, 'Contact updated'] })

    const { rows: contacts } = await client.execute({ sql: 'SELECT * FROM contacts WHERE id = ?', args: [req.params.id] })
    const { rows: tags } = await client.execute({ sql: 'SELECT name FROM tags WHERE contact_id = ? ORDER BY id ASC', args: [req.params.id] })
    const { rows: activity } = await client.execute({ sql: 'SELECT * FROM activity_log WHERE contact_id = ? ORDER BY created_at DESC', args: [req.params.id] })

    res.json({ ...row(contacts[0]), tags: tags.map(t => t.name), activity: activity.map(row) })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// DELETE contact
router.delete('/:id', async (req, res) => {
  try {
    const { rows } = await client.execute({ sql: 'SELECT id FROM contacts WHERE id = ?', args: [req.params.id] })
    if (!rows.length) return res.status(404).json({ error: 'Not found' })

    // Manually cascade since FK pragma doesn't persist over HTTP connections
    await client.execute({ sql: 'DELETE FROM tags WHERE contact_id = ?', args: [req.params.id] })
    await client.execute({ sql: 'DELETE FROM activity_log WHERE contact_id = ?', args: [req.params.id] })
    await client.execute({ sql: 'DELETE FROM contacts WHERE id = ?', args: [req.params.id] })

    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST add tag
router.post('/:id/tags', async (req, res) => {
  try {
    const { name } = req.body
    if (!name) return res.status(400).json({ error: 'Tag name required' })

    const { rows: existing } = await client.execute({ sql: 'SELECT id FROM tags WHERE contact_id = ? AND name = ?', args: [req.params.id, name] })
    if (!existing.length) {
      await client.execute({ sql: 'INSERT INTO tags (contact_id, name) VALUES (?, ?)', args: [req.params.id, name] })
    }

    const { rows: tags } = await client.execute({ sql: 'SELECT name FROM tags WHERE contact_id = ? ORDER BY id ASC', args: [req.params.id] })
    res.json(tags.map(t => t.name))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// DELETE tag
router.delete('/:id/tags/:tag', async (req, res) => {
  try {
    await client.execute({ sql: 'DELETE FROM tags WHERE contact_id = ? AND name = ?', args: [req.params.id, req.params.tag] })
    const { rows: tags } = await client.execute({ sql: 'SELECT name FROM tags WHERE contact_id = ? ORDER BY id ASC', args: [req.params.id] })
    res.json(tags.map(t => t.name))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST add activity
router.post('/:id/activity', async (req, res) => {
  try {
    const { action } = req.body
    if (!action) return res.status(400).json({ error: 'Action required' })

    await client.execute({ sql: 'INSERT INTO activity_log (contact_id, action) VALUES (?, ?)', args: [req.params.id, action] })

    const today = new Date().toISOString().split('T')[0]
    await client.execute({ sql: 'UPDATE contacts SET last_contacted = ? WHERE id = ?', args: [today, req.params.id] })

    const { rows: activity } = await client.execute({ sql: 'SELECT * FROM activity_log WHERE contact_id = ? ORDER BY created_at DESC', args: [req.params.id] })
    res.json(activity.map(row))
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

module.exports = router

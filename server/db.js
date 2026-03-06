require('dotenv').config()
const { createClient } = require('@libsql/client')

const client = createClient({
  url: process.env.TURSO_URL,
  authToken: process.env.TURSO_TOKEN,
})

async function init() {
  // Create tables
  await client.execute(`
    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      company TEXT DEFAULT '',
      email TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      status TEXT DEFAULT 'Active',
      notes TEXT DEFAULT '',
      last_contacted TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `)
  await client.execute(`
    CREATE TABLE IF NOT EXISTS tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contact_id INTEGER NOT NULL,
      name TEXT NOT NULL
    )
  `)
  await client.execute(`
    CREATE TABLE IF NOT EXISTS activity_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contact_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `)

  // Seed if empty
  const { rows } = await client.execute('SELECT COUNT(*) as n FROM contacts')
  if (Number(rows[0].n) === 0) {
    const contacts = [
      ['Sarah Chen',    'Horizon Studios',     'sarah.chen@horizonstudios.com', '+1 (555) 123-4567', 'Active',    'Interested in rebranding project for Q2. Previously worked with them on social media campaign in 2023. Key decision maker - prefers email communication.', '2026-03-03', '2026-02-15T10:00:00'],
      ['Michael Torres','Lumina Creative Co.', 'michael@luminacreative.com',    '+1 (555) 234-5678', 'Warm Lead', 'Met at design conference. Interested in brand identity work.',                                                                                     '2026-02-20', '2026-02-10T10:00:00'],
      ['Emma Williams', 'Blueprint Design',    'emma@blueprintdesign.com',      '+1 (555) 345-6789', 'Dormant',   'Old client. Last project was a website redesign in 2024.',                                                                                          '2025-11-10', '2025-06-01T10:00:00'],
      ['James Park',    'Vertex Media Group',  'james.park@vertexmedia.com',    '+1 (555) 456-7890', 'Active',    'Currently working on video production campaign. High priority client.',                                                                              '2026-03-05', '2026-01-20T10:00:00'],
    ]

    for (const [name, company, email, phone, status, notes, last_contacted, created_at] of contacts) {
      const r = await client.execute({
        sql: `INSERT INTO contacts (name, company, email, phone, status, notes, last_contacted, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [name, company, email, phone, status, notes, last_contacted, created_at],
      })
      const cid = Number(r.lastInsertRowid)

      const seedData = {
        'Sarah Chen':    { tags: ['VIP', 'Design'],       activity: [['Contact added','2026-02-15T10:00:00'],['Meeting scheduled','2026-02-28T14:00:00'],['Email sent','2026-03-03T09:30:00']] },
        'Michael Torres':{ tags: ['Lead'],                activity: [['Contact added','2026-02-10T10:00:00'],['Call made','2026-02-20T11:00:00']] },
        'Emma Williams': { tags: ['Past Client'],         activity: [['Contact added','2025-06-01T10:00:00']] },
        'James Park':    { tags: ['VIP', 'Video'],        activity: [['Contact added','2026-01-20T10:00:00'],['Proposal sent','2026-02-01T09:00:00'],['Meeting scheduled','2026-03-05T10:00:00']] },
      }

      for (const tag of seedData[name].tags) {
        await client.execute({ sql: 'INSERT INTO tags (contact_id, name) VALUES (?, ?)', args: [cid, tag] })
      }
      for (const [action, created_at] of seedData[name].activity) {
        await client.execute({ sql: 'INSERT INTO activity_log (contact_id, action, created_at) VALUES (?, ?, ?)', args: [cid, action, created_at] })
      }
    }

    console.log('Database seeded.')
  }
}

module.exports = { client, init }

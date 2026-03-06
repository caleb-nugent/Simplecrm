const path = require('path')
const express = require('express')
const cors = require('cors')
const { init } = require('./db')
const contactsRouter = require('./routes/contacts')

const app = express()
const PORT = process.env.PORT || 4000
const isProd = process.env.NODE_ENV === 'production'

app.use(cors())
app.use(express.json())

// API routes
app.use('/api/contacts', contactsRouter)

// In production: serve the built React app and handle client-side routing
if (isProd) {
  const distDir = path.join(__dirname, '../client/dist')
  app.use(express.static(distDir))
  app.get('*', (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'))
  })
}

init()
  .then(() => {
    app.listen(PORT, () => console.log(`CRM server running on http://localhost:${PORT}`))
  })
  .catch(err => {
    console.error('Failed to initialize database:', err)
    process.exit(1)
  })

import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import session from 'express-session'
import path from 'path'
import { initializeDb } from './db/connection'

import authRoutes from './routes/auth'
import sessionsRoutes from './routes/sessions'
import settingsRoutes from './routes/settings'
import summaryRoutes from './routes/summary'

// Inicializar base de dados
initializeDb()

const app = express()

// Confiar no reverse proxy (Caddy) para secure cookies via HTTPS
if (process.env.TRUST_PROXY === 'true') {
  app.set('trust proxy', 1)
}

app.use(
  helmet({
    contentSecurityPolicy: false, // Desativar para SPA
  })
)
app.use(compression())
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
)
app.use(express.json())

// Sessões guardadas em SQLite, na mesma pasta da BD principal.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const SQLiteStore = require('connect-sqlite3')(session)
const dbPath = process.env.DB_PATH || path.resolve(__dirname, '../../data/casa.db')
const sessionDbPath = path.dirname(dbPath)

app.use(
  session({
    store: new SQLiteStore({ dir: sessionDbPath, db: 'sessions.db' }),
    secret: process.env.SESSION_SECRET || 'casa-app-secret-change-me',
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 90 * 24 * 60 * 60 * 1000, // 90 dias
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    },
  })
)

// Rotas da API
app.use('/api/auth', authRoutes)
app.use('/api/sessions', sessionsRoutes)
app.use('/api/settings', settingsRoutes)
app.use('/api/summary', summaryRoutes)

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Em produção, servir a SPA
if (process.env.NODE_ENV === 'production') {
  const clientBuildPath = path.resolve(__dirname, '../../client/dist')
  app.use(express.static(clientBuildPath))
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(clientBuildPath, 'index.html'))
    }
  })
}

export default app

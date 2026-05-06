import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import session from 'express-session'
import path from 'path'
import { initializeDb } from './db/connection'

// Importar rotas
import authRoutes from './routes/auth'
import sessionsRoutes from './routes/sessions'
import workerRoutes from './routes/worker'
import settingsRoutes from './routes/settings'
import scheduleRoutes from './routes/schedule'
import calendarRoutes from './routes/calendar'
import paymentsRoutes from './routes/payments'
import holidaysRoutes from './routes/holidays'
import insuranceRoutes from './routes/insurance'
import documentsRoutes from './routes/documents'
import dashboardRoutes from './routes/dashboard'
import adminRoutes from './routes/admin'
import feedRoutes from './routes/feed'

// Inicializar base de dados
initializeDb()

const app = express()

// Confiar no reverse proxy (Caddy) para secure cookies via HTTPS
if (process.env.TRUST_PROXY === 'true') {
  app.set('trust proxy', 1)
}

// Middleware de seguranca e performance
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

// Configurar sessoes com SQLite store
// eslint-disable-next-line @typescript-eslint/no-var-requires
const SQLiteStore = require('connect-sqlite3')(session)

// Use the same data directory as the main DB (persistent volume in production)
const dbPath = process.env.DB_PATH || path.resolve(__dirname, '../../data/casa.db')
const sessionDbPath = path.dirname(dbPath)

app.use(
  session({
    store: new SQLiteStore({
      dir: sessionDbPath,
      db: 'sessions.db',
    }),
    secret: process.env.SESSION_SECRET || 'casa-app-secret-change-me',
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 dias
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    },
  })
)

// Montar rotas da API
app.use('/api/feed', feedRoutes)  // público (token auth), antes de rotas protegidas
app.use('/api/auth', authRoutes)
app.use('/api/sessions', sessionsRoutes)
app.use('/api/worker', workerRoutes)
app.use('/api/settings', settingsRoutes)
app.use('/api/schedule', scheduleRoutes)
app.use('/api/calendar', calendarRoutes)
app.use('/api/payments', paymentsRoutes)
app.use('/api/holidays', holidaysRoutes)
app.use('/api/insurance', insuranceRoutes)
app.use('/api/documents', documentsRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/admin', adminRoutes)

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Em producao, servir ficheiros estaticos do cliente
if (process.env.NODE_ENV === 'production') {
  const clientBuildPath = path.resolve(__dirname, '../../client/dist')
  app.use(express.static(clientBuildPath))

  // SPA fallback - todas as rotas nao-API servem o index.html
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(clientBuildPath, 'index.html'))
    }
  })
}

export default app

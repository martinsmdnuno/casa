-- ============================================================
-- Casa - Registo de visitas das empregadas
-- Schema da base de dados (SQLite)
-- ============================================================

-- Utilizadores da casa (eu + a minha mulher). Login por PIN.
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  pin_hash TEXT NOT NULL DEFAULT '',
  needs_pin_change INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Uma visita das empregadas. Sessão aberta enquanto check_out é NULL.
-- check_in / check_out guardados em ISO 8601 UTC (ex.: 2026-07-03T08:05:00.000Z).
CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  check_in TEXT NOT NULL,
  check_out TEXT,
  num_people INTEGER NOT NULL DEFAULT 1 CHECK (num_people >= 1),
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sessions_check_in ON sessions(check_in);

-- Definições chave/valor (hourly_rate, calc_mode, round_minutes).
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

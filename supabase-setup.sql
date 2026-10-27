-- ============================================================
-- CONFORT ACUARIO - RULETA HALLOWEEN 2026
-- Script de inicialización para Supabase (PostgreSQL)
-- Ejecutar en: Supabase > SQL Editor > New Query
-- ============================================================

-- 1. TABLA PRINCIPAL DE TICKETS
CREATE TABLE IF NOT EXISTS tickets (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  codigo        TEXT UNIQUE NOT NULL,
  estado        TEXT NOT NULL DEFAULT 'PENDIENTE'
                  CHECK (estado IN ('PENDIENTE', 'CANJEADO')),
  fecha_emision TIMESTAMPTZ DEFAULT NOW(),
  branch_id     TEXT NOT NULL,
  branch_name   TEXT NOT NULL,
  prize_title   TEXT NOT NULL,
  prize_subtitle    TEXT DEFAULT '',
  prize_disclaimer  TEXT DEFAULT '',
  fecha_canje   TIMESTAMPTZ,
  branch_canje  TEXT,
  cajero_notas  TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 2. ÍNDICES PARA BÚSQUEDA RÁPIDA
CREATE INDEX IF NOT EXISTS idx_tickets_codigo    ON tickets(codigo);
CREATE INDEX IF NOT EXISTS idx_tickets_branch_id ON tickets(branch_id);
CREATE INDEX IF NOT EXISTS idx_tickets_estado    ON tickets(estado);
CREATE INDEX IF NOT EXISTS idx_tickets_fecha     ON tickets(fecha_emision DESC);

-- 3. ROW LEVEL SECURITY (acceso sin autenticación para el kiosko)
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Insertar tickets" ON tickets;
DROP POLICY IF EXISTS "Leer tickets"    ON tickets;
DROP POLICY IF EXISTS "Actualizar tickets" ON tickets;

CREATE POLICY "Insertar tickets"    ON tickets FOR INSERT WITH CHECK (true);
CREATE POLICY "Leer tickets"        ON tickets FOR SELECT USING (true);
CREATE POLICY "Actualizar tickets"  ON tickets FOR UPDATE USING (true);

-- 4. HABILITAR REAL-TIME (para el panel Admin en vivo)
ALTER PUBLICATION supabase_realtime ADD TABLE tickets;

-- ============================================================
-- VERIFICAR que la tabla fue creada correctamente:
-- SELECT * FROM tickets LIMIT 5;
-- ============================================================

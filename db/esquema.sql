-- Crea mi agente · esquema de la memoria (Neon Postgres)
-- Se crea solo con: npm run db:crear

-- Cada persona que escribe por WhatsApp es un lead
CREATE TABLE IF NOT EXISTS leads (
  telefono            TEXT PRIMARY KEY,          -- id del contacto en WhatsApp
  nombre              TEXT,
  email               TEXT,
  interes             TEXT,                      -- qué busca, en palabras del agente
  estado              TEXT NOT NULL DEFAULT 'nuevo', -- nuevo · cualificado · cita · cliente · descartado
  notas               TEXT,
  conversacion_id     TEXT,                      -- id de la conversación en Zernio
  ultimo_entrante_en  TIMESTAMPTZ,               -- último mensaje del cliente (ventana de 24 h)
  seguimiento_enviado_en TIMESTAMPTZ,
  creado_en           TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizado_en      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Historial de la conversación (solo texto)
CREATE TABLE IF NOT EXISTS mensajes (
  id        BIGSERIAL PRIMARY KEY,
  telefono  TEXT NOT NULL,
  rol       TEXT NOT NULL CHECK (rol IN ('user', 'assistant')),
  texto     TEXT NOT NULL,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mensajes_telefono_idx ON mensajes (telefono, creado_en);

-- Citas que agenda el agente
CREATE TABLE IF NOT EXISTS citas (
  id                    BIGSERIAL PRIMARY KEY,
  telefono              TEXT NOT NULL,
  inicio                TIMESTAMPTZ NOT NULL,
  fin                   TIMESTAMPTZ NOT NULL,
  motivo                TEXT,
  evento_calendar_id    TEXT,
  recordatorio_enviado  BOOLEAN NOT NULL DEFAULT false,
  creado_en             TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Webhooks ya procesados (Zernio puede reenviar el mismo evento)
CREATE TABLE IF NOT EXISTS eventos_procesados (
  id        TEXT PRIMARY KEY,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tokens de cada llamada a Claude, para saber cuánto gasta el agente
CREATE TABLE IF NOT EXISTS usos (
  id            BIGSERIAL PRIMARY KEY,
  telefono      TEXT NOT NULL,
  canal         TEXT NOT NULL,                   -- whatsapp · web · terminal
  modelo        TEXT NOT NULL,
  entrada       INTEGER NOT NULL,
  salida        INTEGER NOT NULL,
  cache_leida   INTEGER NOT NULL DEFAULT 0,
  cache_escrita INTEGER NOT NULL DEFAULT 0,
  coste         DOUBLE PRECISION,                -- dólares estimados; vacío si no conocemos el precio
  creado_en     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS usos_creado_idx ON usos (creado_en);

-- Mensajes contestados cada día, para el límite diario
CREATE TABLE IF NOT EXISTS mensajes_por_dia (
  dia DATE PRIMARY KEY,
  n   INTEGER NOT NULL
);

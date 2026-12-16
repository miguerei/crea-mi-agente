/**
 * Toda la configuración sale de variables de entorno (ver .env.example).
 * Si falta una pieza, el agente sigue funcionando y esa pieza se simula,
 * así puedes probar todo en local sin tener todas las cuentas creadas.
 */
const leer = (nombre: string) => (process.env[nombre] ?? "").trim();

export const config = {
  claude: {
    apiKey: leer("ANTHROPIC_API_KEY"),
    modelo: leer("CLAUDE_MODEL") || "claude-sonnet-5-5",
  },
  db: { url: leer("DATABASE_URL") },
  zernio: {
    apiKey: leer("ZERNIO_API_KEY"),
    webhookSecret: leer("ZERNIO_WEBHOOK_SECRET"),
    cuentaWhatsapp: leer("ZERNIO_WHATSAPP_ACCOUNT_ID"),
    emailAccountId: leer("ZERNIO_EMAIL_ACCOUNT_ID"),
    plantillaSeguimiento: leer("ZERNIO_PLANTILLA_SEGUIMIENTO"),
    plantillaIdioma: leer("ZERNIO_PLANTILLA_IDIOMA") || "es",
  },
  emailResponsable: leer("EMAIL_RESPONSABLE"),
  google: {
    serviceAccountJson: leer("GOOGLE_SERVICE_ACCOUNT_JSON"),
    calendarId: leer("GOOGLE_CALENDAR_ID"),
    sheetsId: leer("GOOGLE_SHEETS_ID"),
  },
  cronSecret: leer("CRON_SECRET"),
  /** Contraseña del chat web y de la página de gasto. */
  chatClave: leer("CHAT_CLAVE"),
  /** Mensajes que contesta al día, sumando todos los canales. Evita sorpresas en la factura. */
  limiteMensajesDia: Number(leer("LIMITE_MENSAJES_DIA") || 100),
  enProduccion: process.env.NODE_ENV === "production",
  negocio: {
    zonaHoraria: leer("ZONA_HORARIA") || "Europe/Madrid",
    horarioInicio: Number(leer("HORARIO_INICIO") || 9),
    horarioFin: Number(leer("HORARIO_FIN") || 18),
    duracionCitaMinutos: Number(leer("DURACION_CITA_MINUTOS") || 30),
  },
};

/** Qué piezas están configuradas (solo sí/no, nunca el valor). */
export function estadoConfiguracion() {
  return {
    "Claude API (el cerebro)": Boolean(config.claude.apiKey),
    "Neon (la memoria)": Boolean(config.db.url),
    "Chat web privado": config.chatClave.length >= 12,
    "Zernio (WhatsApp)": Boolean(config.zernio.apiKey),
    "Firma del webhook": Boolean(config.zernio.webhookSecret),
    "Email al responsable": Boolean(config.zernio.apiKey && config.zernio.emailAccountId && config.emailResponsable),
    "Google Calendar (reservas)": Boolean(config.google.serviceAccountJson && config.google.calendarId),
    "Google Sheets (CRM)": Boolean(config.google.serviceAccountJson && config.google.sheetsId),
    "Cron protegido": Boolean(config.cronSecret),
  };
}

export const log = (...args: unknown[]) => console.log("[agente]", ...args);

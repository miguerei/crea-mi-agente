/**
 * Google Calendar (reservas del negocio) y Google Sheets (CRM) con una cuenta de servicio.
 * Pasos en el README: crear la cuenta de servicio, pegar su JSON en GOOGLE_SERVICE_ACCOUNT_JSON
 * y compartir el calendario (y la hoja) con el email de esa cuenta.
 */
import { JWT } from "google-auth-library";
import { config } from "../config";

let cliente: JWT | null = null;

function google(): JWT | null {
  if (!config.google.serviceAccountJson) return null;
  if (!cliente) {
    const cuenta = JSON.parse(config.google.serviceAccountJson);
    cliente = new JWT({
      email: cuenta.client_email,
      key: String(cuenta.private_key).replace(/\\n/g, "\n"),
      scopes: ["https://www.googleapis.com/auth/calendar", "https://www.googleapis.com/auth/spreadsheets"],
    });
  }
  return cliente;
}

async function llamar(url: string, metodo: "GET" | "POST", cuerpo?: unknown) {
  const c = google();
  if (!c) throw new Error("Google no está configurado");
  const { token } = await c.getAccessToken();
  const res = await fetch(url, {
    method: metodo,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  if (!res.ok) throw new Error(`Google respondió ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

export const calendarConfigurado = () => Boolean(config.google.serviceAccountJson && config.google.calendarId);
export const sheetsConfigurado = () => Boolean(config.google.serviceAccountJson && config.google.sheetsId);

/** Tramos ocupados del calendario entre dos fechas. */
export async function ocupado(desde: Date, hasta: Date): Promise<{ start: string; end: string }[]> {
  const id = config.google.calendarId;
  const r = await llamar("https://www.googleapis.com/calendar/v3/freeBusy", "POST", {
    timeMin: desde.toISOString(),
    timeMax: hasta.toISOString(),
    timeZone: config.negocio.zonaHoraria,
    items: [{ id }],
  });
  return r.calendars?.[id]?.busy ?? [];
}

/** Crea el evento de la cita y devuelve su id. */
export async function crearEvento(e: { inicio: Date; fin: Date; titulo: string; descripcion: string }): Promise<string> {
  const id = encodeURIComponent(config.google.calendarId);
  const r = await llamar(`https://www.googleapis.com/calendar/v3/calendars/${id}/events`, "POST", {
    summary: e.titulo,
    description: e.descripcion,
    start: { dateTime: e.inicio.toISOString(), timeZone: config.negocio.zonaHoraria },
    end: { dateTime: e.fin.toISOString(), timeZone: config.negocio.zonaHoraria },
  });
  return r.id;
}

/** Añade una fila a la primera hoja del CRM. */
export async function anadirFilaCRM(fila: (string | number)[]) {
  const id = config.google.sheetsId;
  await llamar(
    `https://sheets.googleapis.com/v4/spreadsheets/${id}/values/A1:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    "POST",
    { values: [fila] },
  );
}

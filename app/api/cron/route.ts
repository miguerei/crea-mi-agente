/**
 * Cron /api/cron · recordatorios y seguimiento de prospectos.
 * Vercel lo llama según vercel.json (en el plan gratis, una vez al día).
 * Para que sea cada hora: plan Pro de Vercel, o un programador externo gratis (ver README).
 */
import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { enviarEmail, enviarMensaje } from "@/canales/zernio";
import { config, log } from "@/config";
import { citasParaRecordar, marcarRecordatorioEnviado, marcarSeguimientoEnviado, obtenerLead, prospectosSinRespuesta, resumenDelDia } from "@/db";
import { legible } from "@/tiempo";

export const runtime = "nodejs";
export const maxDuration = 60;

const VENTANA_24H = 24 * 3600_000;

function autorizado(req: Request) {
  if (!config.cronSecret) return false; // sin CRON_SECRET, el cron no se ejecuta
  const recibido = Buffer.from(req.headers.get("authorization") ?? "");
  const esperado = Buffer.from(`Bearer ${config.cronSecret}`);
  return recibido.length === esperado.length && timingSafeEqual(recibido, esperado);
}

/** Dentro de las 24 h desde el último mensaje del cliente, WhatsApp deja escribir texto libre. */
const dentroDeVentana = (ultimo?: string | null) => Boolean(ultimo && Date.now() - +new Date(ultimo) < VENTANA_24H);

export async function GET(req: Request) {
  if (!autorizado(req)) return NextResponse.json({ error: "no autorizado" }, { status: 401 });

  const informe = { recordatorios: 0, seguimientos: 0, omitidos: 0 };

  // 1. Recordatorios de las citas de las próximas 24 h
  for (const cita of await citasParaRecordar(24)) {
    if (cita.telefono.startsWith("web:")) continue; // quien reservó por la web no tiene WhatsApp
    const lead = await obtenerLead(cita.telefono);
    const texto = `Hola${lead?.nombre ? ` ${lead.nombre}` : ""}, te recuerdo tu cita del ${legible(new Date(cita.inicio))}. Si necesitas cambiarla, respóndeme por aquí.`;
    const ok = dentroDeVentana(lead?.ultimo_entrante_en)
      ? await enviarMensaje({ conversacionId: lead?.conversacion_id, telefono: cita.telefono, texto })
      : await conPlantilla(cita.telefono, lead?.nombre ?? "");
    if (ok) {
      await marcarRecordatorioEnviado(cita.id);
      informe.recordatorios++;
    } else informe.omitidos++;
  }

  // 2. Seguimiento a prospectos que dejaron de contestar
  for (const lead of await prospectosSinRespuesta(20)) {
    const texto = `Hola${lead.nombre ? ` ${lead.nombre}` : ""}, ¿pudiste pensarlo? Si quieres, te busco un hueco para hablar.`;
    const ok = dentroDeVentana(lead.ultimo_entrante_en)
      ? await enviarMensaje({ conversacionId: lead.conversacion_id, telefono: lead.telefono, texto })
      : await conPlantilla(lead.telefono, lead.nombre ?? "");
    if (ok) {
      await marcarSeguimientoEnviado(lead.telefono);
      informe.seguimientos++;
    } else informe.omitidos++;
  }

  // 3. Resumen al responsable: solo en la llamada que lleva ?resumen=1 (la diaria de vercel.json)
  if (new URL(req.url).searchParams.has("resumen")) {
    const r = await resumenDelDia();
    await enviarEmail("Resumen del agente", `Leads nuevos en 24 h: ${r.leadsNuevos}\nCitas próximas: ${r.citasProximas}\nRecordatorios enviados ahora: ${informe.recordatorios}\nSeguimientos enviados ahora: ${informe.seguimientos}`);
  }

  log("cron", informe);
  return NextResponse.json({ ok: true, ...informe });
}

/** Fuera de la ventana de 24 h, WhatsApp solo deja escribir con una plantilla aprobada por Meta. */
async function conPlantilla(telefono: string, nombre: string) {
  if (!config.zernio.plantillaSeguimiento) return false; // sin plantilla, no escribimos
  return enviarMensaje({
    telefono,
    plantilla: { nombre: config.zernio.plantillaSeguimiento, idioma: config.zernio.plantillaIdioma, variables: nombre ? [nombre] : [] },
  });
}

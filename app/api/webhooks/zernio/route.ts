/**
 * Webhook /api/webhooks/zernio
 * Zernio llama aquí con cada mensaje de WhatsApp. Hay que contestar en menos de 5 s,
 * así que respondemos 200 enseguida y el agente trabaja después (after()).
 */
import { after, NextResponse } from "next/server";
import { runAgent } from "@/agent/agent";
import { enviarMensaje, leerWebhook, verificarFirma } from "@/canales/zernio";
import { log } from "@/config";
import { guardarLead, marcarEventoProcesado } from "@/db";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const cuerpo = await req.text(); // el cuerpo exacto, para comprobar la firma
  if (!verificarFirma(cuerpo, req.headers)) {
    return NextResponse.json({ error: "firma no válida" }, { status: 401 });
  }

  let json: unknown;
  try {
    json = JSON.parse(cuerpo);
  } catch {
    return NextResponse.json({ ok: true, ignorado: "json no válido" });
  }

  const mensaje = leerWebhook(json, req.headers);
  if (!mensaje || mensaje.saliente || !mensaje.texto.trim()) {
    return NextResponse.json({ ok: true, ignorado: true });
  }

  after(async () => {
    try {
      // Zernio puede reenviar el mismo evento: solo lo procesamos una vez.
      if (!(await marcarEventoProcesado(mensaje.eventoId))) return;

      await guardarLead({
        telefono: mensaje.telefono,
        nombre: mensaje.nombre,
        conversacion_id: mensaje.conversacionId,
        ultimo_entrante_en: new Date().toISOString(),
      });

      const respuesta = await runAgent(mensaje.texto, {
        canal: "whatsapp",
        telefono: mensaje.telefono,
        nombre: mensaje.nombre,
        conversacionId: mensaje.conversacionId,
      });
      await enviarMensaje({ conversacionId: mensaje.conversacionId, telefono: mensaje.telefono, texto: respuesta });
    } catch (e) {
      log("Error procesando el mensaje:", e);
    }
  });

  return NextResponse.json({ ok: true });
}

export async function GET() {
  return NextResponse.json({ ok: true, info: "Webhook de Zernio listo. Zernio debe llamar aquí con POST." });
}

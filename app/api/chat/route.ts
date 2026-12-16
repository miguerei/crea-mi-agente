import { NextResponse } from "next/server";
import { quienEntra } from "@/acceso";
import { runAgent } from "@/agent/agent";
import { config, log } from "@/config";
import { hayBaseDeDatos } from "@/db";

export const runtime = "nodejs";
export const maxDuration = 60;

/** El chat web: usa el mismo agente que WhatsApp. */
export async function POST(req: Request) {
  const id = await quienEntra();
  if (!id) return NextResponse.json({ error: "Entra con tu contraseña." }, { status: 401 });
  // Sin memoria no se puede aplicar el límite diario, así que en internet no se abre.
  if (config.enProduccion && !hayBaseDeDatos()) return NextResponse.json({ error: "Falta conectar la memoria (DATABASE_URL)." }, { status: 503 });

  const { texto } = (await req.json().catch(() => ({}))) as { texto?: unknown };
  if (typeof texto !== "string" || !texto.trim()) return NextResponse.json({ error: "Escribe un mensaje." }, { status: 400 });
  if (texto.length > 2000) return NextResponse.json({ error: "Usa menos de 2.000 caracteres." }, { status: 400 });

  try {
    const respuesta = await runAgent(texto.trim(), { canal: "web", telefono: `web:${id}`, nombre: null, conversacionId: null });
    return NextResponse.json({ respuesta });
  } catch (e) {
    log("Error en el chat web:", e);
    return NextResponse.json({ error: "Algo ha fallado. Mira los registros de Vercel." }, { status: 500 });
  }
}

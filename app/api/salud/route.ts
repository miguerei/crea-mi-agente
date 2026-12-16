import { NextResponse } from "next/server";
import { hayClave } from "@/acceso";
import { config } from "@/config";
import { hayBaseDeDatos, resumenUsos } from "@/db";

export const dynamic = "force-dynamic";

/** «npm run desplegar» la usa para comprobar que todo responde. Solo dice sí o no. */
export async function GET() {
  const memoria = hayBaseDeDatos() && (await resumenUsos().then(() => true, () => false));
  const estado = { plantilla: "crea-mi-agente", cerebro: Boolean(config.claude.apiKey), memoria, chat: hayClave() };
  return NextResponse.json(estado, { status: estado.cerebro && memoria && estado.chat ? 200 : 503 });
}

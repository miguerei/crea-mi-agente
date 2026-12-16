import { NextResponse } from "next/server";
import { claveCorrecta, COOKIE, crearPase, DURACION } from "@/acceso";
import { config } from "@/config";

/** Entra en /chat y /uso con la contraseña. */
export async function POST(req: Request) {
  const { clave } = (await req.json().catch(() => ({}))) as { clave?: unknown };
  await new Promise((r) => setTimeout(r, 600)); // frena a quien prueba contraseñas
  if (typeof clave !== "string" || !claveCorrecta(clave)) {
    return NextResponse.json({ error: "La contraseña no es correcta." }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, crearPase(), { httpOnly: true, secure: config.enProduccion, sameSite: "strict", path: "/", maxAge: DURACION });
  return res;
}

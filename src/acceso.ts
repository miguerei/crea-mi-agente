/** La puerta de /chat y /uso: una contraseña (CHAT_CLAVE) y una cookie firmada que dura 30 días. */
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { config } from "./config";

export const COOKIE = "acceso_agente";
export const DURACION = 30 * 24 * 3600;

const firmar = (t: string) => createHmac("sha256", config.chatClave).update(t).digest("hex");
const iguales = (a: string, b: string) => {
  const x = createHmac("sha256", "comparar").update(a).digest();
  const y = createHmac("sha256", "comparar").update(b).digest();
  return timingSafeEqual(x, y);
};

/** En internet, sin una contraseña larga no se abre nada. */
export const hayClave = () => config.chatClave.length >= 12;
/** En tu ordenador (npm run dev) puedes ensayar antes de crear la contraseña. */
const ensayoLocal = () => !config.enProduccion && !hayClave();

export const claveCorrecta = (clave: string) => hayClave() && iguales(clave, config.chatClave);

/** Valor de la cookie: un id de conversación, la caducidad y la firma. */
export function crearPase() {
  const base = `${crypto.randomUUID()}.${Math.floor(Date.now() / 1000) + DURACION}`;
  return `${base}.${firmar(base)}`;
}

/** Devuelve el id de la conversación si la persona puede entrar, o null. */
export async function quienEntra(): Promise<string | null> {
  if (ensayoLocal()) return "ensayo";
  if (!hayClave()) return null;
  const [id, caduca, firma] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!id || !caduca || !firma || !iguales(firma, firmar(`${id}.${caduca}`))) return null;
  return Number(caduca) > Date.now() / 1000 ? id : null;
}

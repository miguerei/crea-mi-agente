// Lo que comparten la escalera, los pasos y el despliegue. Sin dependencias: funciona antes de npm install.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENV = path.join(RAIZ, ".env.local");
const ESTADO = path.join(RAIZ, ".guia", "estado.json");

export const PASOS = JSON.parse(readFileSync(path.join(RAIZ, "guia", "pasos.json"), "utf8"));

/** Claves: solo las escribe la persona, en la página de la guía. */
export const SECRETAS = [...new Set(PASOS.flatMap((p) => p.claves))];
/** Se crean solas. Nadie tiene que verlas. */
export const AUTOMATICAS = ["CRON_SECRET"];
/** Ajustes que no son secretos: los puede cambiar tu IA con «npm run ajustar». */
export const AJUSTES = [
  "CLAUDE_MODEL", "ZONA_HORARIA", "HORARIO_INICIO", "HORARIO_FIN", "DURACION_CITA_MINUTOS", "EMAIL_RESPONSABLE",
  "LIMITE_MENSAJES_DIA", "GOOGLE_CALENDAR_ID", "GOOGLE_SHEETS_ID", "ZERNIO_WHATSAPP_ACCOUNT_ID",
  "ZERNIO_EMAIL_ACCOUNT_ID", "ZERNIO_PLANTILLA_SEGUIMIENTO", "ZERNIO_PLANTILLA_IDIOMA",
];

export const leerEnv = () => (existsSync(ENV) ? parseEnv(readFileSync(ENV, "utf8")) : {});

/** Cambia una línea de .env.local y deja el resto como estaba. */
export function guardarEnv(nombre, valor) {
  if (![...SECRETAS, ...AUTOMATICAS, ...AJUSTES].includes(nombre)) throw new Error(`${nombre} no es un ajuste de esta plantilla.`);
  valor = String(valor).trim();
  if (nombre === "GOOGLE_SERVICE_ACCOUNT_JSON") {
    try { valor = JSON.stringify(JSON.parse(valor)); } catch { throw new Error("Eso no es el archivo JSON completo de Google."); }
  }
  if (!valor) throw new Error("Está vacío.");
  if (/[\r\n'$]/.test(valor)) throw new Error("No puede tener saltos de línea, comillas simples ni el símbolo $.");
  const linea = /^[\w.:/@%+,-]+$/.test(valor) ? `${nombre}=${valor}` : `${nombre}='${valor}'`;
  const lineas = existsSync(ENV) ? readFileSync(ENV, "utf8").split(/\r?\n/) : [];
  const i = lineas.findIndex((l) => l.startsWith(`${nombre}=`));
  if (i >= 0) lineas[i] = linea;
  else lineas.push(linea);
  writeFileSync(ENV, lineas.join("\n").replace(/\n*$/, "\n"), { mode: 0o600 });
}

/** Comprueba la forma de una clave sin enviarla a ningún sitio. Devuelve el problema, o null. */
export function problemaDeClave(nombre, valor) {
  const v = String(valor).trim();
  if (nombre === "ANTHROPIC_API_KEY" && !v.startsWith("sk-ant-")) return "La clave de Claude empieza por sk-ant-";
  if (nombre === "DATABASE_URL" && !/^postgres(ql)?:\/\//.test(v)) return "La dirección de Neon empieza por postgresql://";
  if (nombre === "CHAT_CLAVE" && v.length < 12) return "Usa 12 caracteres o más.";
  if (nombre === "ZERNIO_WEBHOOK_SECRET" && v.length < 16) return "Usa 16 caracteres o más.";
  return null;
}

/** Evita que una clave acabe por error en la pantalla o en el progreso. */
export const pareceClave = (t) => /sk-[a-z0-9]|postgres(ql)?:\/\/|-----BEGIN|AIza|whsec_/i.test(t);

const INICIAL = { paso: 1, terminado: false, frase: "Escribe en tu chat: «empezamos»", agente: "", trabajo: "", url: "" };
export function leerEstado() {
  try { return { ...INICIAL, ...JSON.parse(readFileSync(ESTADO, "utf8")) }; } catch { return { ...INICIAL }; }
}
export function guardarEstado(cambios) {
  const nuevo = { ...leerEstado(), ...cambios };
  mkdirSync(path.dirname(ESTADO), { recursive: true });
  writeFileSync(ESTADO, JSON.stringify(nuevo, null, 2));
  return nuevo;
}

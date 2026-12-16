/** Revisa qué piezas tienes configuradas y valida las instrucciones: npm run comprobar */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { config, estadoConfiguracion } from "../src/config";

let errores = 0;
const mal = (t: string) => { errores++; console.log(`  ✖ ${t}`); };
const bien = (t: string) => console.log(`  ✔ ${t}`);

console.log("\nPiezas conectadas");
for (const [pieza, ok] of Object.entries(estadoConfiguracion())) console.log(`  ${ok ? "✔" : "○"} ${pieza}${ok ? "" : " (simulado)"}`);

console.log("\nInstrucciones del agente (agentes/*.md)");
const md = existsSync("agentes") ? readdirSync("agentes").filter((f) => f.endsWith(".md")) : [];
if (!md.length) mal("No hay archivos .md en agentes/");
for (const f of md) {
  const t = readFileSync(`agentes/${f}`, "utf8");
  if (t.trim().length < 50) mal(`${f} está casi vacío`);
  else bien(`${f} (${t.length} caracteres)`);
}

console.log("\nComprobaciones");
if (config.google.serviceAccountJson) {
  try {
    const j = JSON.parse(config.google.serviceAccountJson);
    if (!j.client_email || !j.private_key) mal("GOOGLE_SERVICE_ACCOUNT_JSON no tiene client_email o private_key");
    else bien(`Cuenta de servicio: comparte tu calendario con ${j.client_email}`);
  } catch {
    mal("GOOGLE_SERVICE_ACCOUNT_JSON no es un JSON válido (pégalo en una sola línea)");
  }
}
if (config.zernio.webhookSecret && config.zernio.webhookSecret.length < 16) mal("ZERNIO_WEBHOOK_SECRET es muy corto");
if (config.cronSecret && config.cronSecret.length < 16) mal("CRON_SECRET es muy corto (usa 16 caracteres o más)");
if (!config.cronSecret) console.log("  ○ Sin CRON_SECRET: los recordatorios no se envían");
if (!["claude-sonnet-5-5", "claude-haiku-5-5", "claude-opus-5-5"].includes(config.claude.modelo)) console.log(`  ○ Modelo personalizado: ${config.claude.modelo}`);
if (existsSync(".env") && !existsSync(".env.local")) console.log("  ○ Usas .env: renómbralo a .env.local");

if (config.chatClave && config.chatClave.length < 12) mal("CHAT_CLAVE es muy corta (usa 12 caracteres o más)");
if (!Number.isInteger(config.limiteMensajesDia) || config.limiteMensajesDia < 1) mal("LIMITE_MENSAJES_DIA tiene que ser un número entero mayor que 0");

console.log(errores ? `\n${errores} cosa(s) por corregir.\n` : "\nTodo en orden.\n");
process.exit(errores ? 1 : 0);

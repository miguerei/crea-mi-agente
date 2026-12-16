// Publica tu agente en Vercel desde esta carpeta, sin GitHub: npm run desplegar [-- --nombre mi-agente]
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { AJUSTES, AUTOMATICAS, guardarEnv, guardarEstado, leerEnv, RAIZ, SECRETAS } from "../guia/comun.mjs";
import { proteger } from "../guia/proteger.mjs";

proteger();

const VERCEL = "vercel@69.2.0";
const { values } = parseArgs({ options: { nombre: { type: "string" } } });
const parar = (texto) => { console.error(`\n✖ ${texto}\n`); process.exit(1); };

/** Los argumentos son siempre nuestros; las claves viajan por la entrada estándar, nunca en la orden. */
function orden(programa, args, { entrada, capturar } = {}) {
  const r = spawnSync(programa, args, {
    cwd: RAIZ, encoding: "utf8", input: entrada, shell: process.platform === "win32",
    stdio: [entrada === undefined ? "inherit" : "pipe", capturar ? "pipe" : "inherit", capturar ? "pipe" : "inherit"],
  });
  if (r.error) parar(`No se ha podido ejecutar ${programa}: ${r.error.message}`);
  return r;
}
const vercel = (args, opciones) => orden("npx", ["--yes", VERCEL, ...args], opciones);

// 1. ¿Está todo lo necesario?
const antes = leerEnv();
const faltan = ["ANTHROPIC_API_KEY", "DATABASE_URL", "CHAT_CLAVE"].filter((n) => !antes[n]);
if (faltan.length) parar(`Faltan ${faltan.join(", ")}. Pégalas en la página de la guía (npm run guia).`);
if (!antes.CRON_SECRET) guardarEnv("CRON_SECRET", randomBytes(24).toString("hex"));
const env = leerEnv();

// 2. ¿Has entrado en Vercel? Eso lo hace siempre la persona.
if (vercel(["whoami"], { capturar: true, entrada: "" }).status !== 0) parar("Entra en Vercel con: npx vercel login\n  Después repite: npm run desplegar");

// 3. ¿Funciona en tu ordenador?
for (const tarea of ["comprobar", "db:crear", "typecheck", "build"]) {
  console.log(`\n── ${tarea}`);
  if (orden("npm", ["run", "--silent", tarea]).status !== 0) parar(`Ha fallado «${tarea}». No se ha publicado nada.`);
}

// 4. El proyecto de Vercel, enlazado a esta carpeta.
if (!existsSync(path.join(RAIZ, ".vercel", "project.json"))) {
  const nombre = (values.nombre ?? path.basename(RAIZ)).toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "mi-agente";
  console.log(`\n── Creando el proyecto «${nombre}» en Vercel`);
  const creado = vercel(["project", "create", nombre], { capturar: true, entrada: "" });
  if (creado.status !== 0) {
    parar(`Vercel no ha creado «${nombre}»: ${creado.stderr.trim().split("\n").pop()}\n  Si el nombre ya existe, elige otro: npm run desplegar -- --nombre otro-nombre`);
  }
  if (vercel(["link", "--yes", "--project", nombre]).status !== 0) parar("No se ha podido enlazar el proyecto.");
}

// 5. Las claves y los ajustes.
console.log("\n── Guardando claves y ajustes en Vercel");
for (const nombre of [...SECRETAS, ...AUTOMATICAS, ...AJUSTES]) {
  if (!env[nombre]) continue;
  const tipo = AJUSTES.includes(nombre) ? "config" : "secret";
  const r = vercel(["env", "add", nombre, "production", "--force", "--yes", "--type", tipo], { entrada: env[nombre], capturar: true });
  if (r.status !== 0) parar(`Vercel no ha aceptado ${nombre}. Repite: npm run desplegar`);
  console.log(`  ✔ ${nombre}`);
}

// 6. A la nube.
console.log("\n── Publicando");
const d = vercel(["deploy", "--prod", "--yes"], { capturar: true, entrada: "" });
if (d.status !== 0) parar(`Vercel no ha podido publicar:\n${d.stderr.trim().split("\n").slice(-12).join("\n")}`);

// 7. La dirección pública. La de cada despliegue puede pedir el inicio de sesión de Vercel; la de producción, no.
const direcciones = [...new Set(`${d.stdout}\n${d.stderr}`.match(/https:\/\/[a-z0-9-]+\.vercel\.app/g) ?? [])].sort((a, b) => a.length - b.length);
const detalle = direcciones.length ? vercel(["inspect", direcciones[0]], { capturar: true, entrada: "" }) : null;
for (const u of `${detalle?.stdout}\n${detalle?.stderr}`.match(/https:\/\/[a-z0-9.-]+\.[a-z]{2,}/g) ?? []) if (u.endsWith(".vercel.app") && !direcciones.includes(u)) direcciones.push(u);
direcciones.sort((a, b) => a.length - b.length);

let url = "";
let salud = null;
for (let intento = 0; intento < 5 && !url; intento++) {
  for (const u of direcciones) {
    const r = await fetch(`${u}/api/salud`, { redirect: "manual", signal: AbortSignal.timeout(20_000) }).catch(() => null);
    const datos = await r?.json().catch(() => null);
    if (datos?.plantilla !== "crea-mi-agente") continue;
    salud = datos;
    if (r.ok) { url = u; break; }
  }
  if (!url) await new Promise((r) => setTimeout(r, 3000));
}
if (!url) {
  parar(salud
    ? `Está publicado, pero falta algo: ${JSON.stringify(salud)}`
    : `Está publicado, pero no responde en público: ${direcciones.join(", ") || "sin dirección"}\n  Mira en Vercel: Settings → Deployment Protection.`);
}
guardarEstado({ url });
console.log(`
✔ Tu agente está en la nube
  Chat privado     ${url}/chat
  Gasto            ${url}/uso
  Webhook Zernio   ${url}/api/webhooks/zernio
`);

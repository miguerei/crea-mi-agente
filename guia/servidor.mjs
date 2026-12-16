// La escalera visual: npm run guia → http://localhost:4321
// Solo escucha en tu ordenador. Las claves que pegas van a .env.local y nunca se devuelven ni se muestran.
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { guardarEnv, leerEnv, leerEstado, PASOS, problemaDeClave, RAIZ, SECRETAS } from "./comun.mjs";
import { proteger } from "./proteger.mjs";

proteger();

const PUERTO = Number(process.env.PUERTO_GUIA || 4321);
const PASE = randomBytes(24).toString("hex"); // solo lo conoce la página que servimos nosotros
const HOSTS = [`localhost:${PUERTO}`, `127.0.0.1:${PUERTO}`];

const json = (res, codigo, datos) => {
  res.writeHead(codigo, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(datos));
};

const servidor = createServer(async (req, res) => {
  if (!HOSTS.includes(req.headers.host)) return json(res, 403, { error: "No permitido" });

  if (req.method === "GET" && req.url === "/") {
    const nonce = randomBytes(16).toString("base64");
    const html = readFileSync(path.join(RAIZ, "guia", "index.html"), "utf8").replaceAll("__NONCE__", nonce).replace("__PASE__", PASE);
    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; connect-src 'self'; img-src data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`,
    });
    return res.end(html);
  }

  if (req.method === "GET" && req.url === "/estado") {
    const env = leerEnv();
    return json(res, 200, { ...leerEstado(), pasos: PASOS, claves: Object.fromEntries(SECRETAS.map((n) => [n, Boolean(env[n])])) });
  }

  if (req.method === "POST" && req.url === "/clave") {
    const origen = (req.headers.origin ?? "").replace("http://", "");
    if (!HOSTS.includes(origen) || req.headers["x-pase"] !== PASE) return json(res, 403, { error: "Recarga la página e inténtalo otra vez." });
    let cuerpo = "";
    for await (const trozo of req) {
      cuerpo += trozo;
      if (cuerpo.length > 20_000) return json(res, 413, { error: "Es demasiado largo." });
    }
    try {
      const { nombre, valor } = JSON.parse(cuerpo);
      if (!SECRETAS.includes(nombre)) return json(res, 400, { error: "No conozco esa clave." });
      const problema = problemaDeClave(nombre, valor);
      if (problema) return json(res, 400, { error: problema });
      guardarEnv(nombre, valor);
      console.log(`✔ ${nombre} guardada en tu ordenador.`);
      return json(res, 200, { ok: true });
    } catch (e) {
      return json(res, 400, { error: e instanceof SyntaxError ? "No se ha podido leer." : e.message });
    }
  }
  json(res, 404, { error: "No existe" });
});

servidor.on("error", (e) => {
  if (e.code !== "EADDRINUSE") throw e;
  console.log(`El puerto ${PUERTO} ya está ocupado. Si es la guía, ábrela en http://localhost:${PUERTO}`);
  console.log("Si es otro programa, usa otro puerto con la variable PUERTO_GUIA.");
  process.exit(1);
});
servidor.listen(PUERTO, "127.0.0.1", () => console.log(`Tu escalera está en http://localhost:${PUERTO}`));

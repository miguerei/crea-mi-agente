/** Cuánto gasta tu agente: npm run gasto  ·  con previsión: npm run gasto -- 300 (conversaciones al mes) */
import { hayBaseDeDatos, resumenUsos } from "../src/db";
import { dolares } from "../src/precios";

if (!hayBaseDeDatos()) {
  console.log("Conecta la memoria (DATABASE_URL) para guardar y ver el gasto.");
  process.exit(0);
}
const r = await resumenUsos();
console.log(`
  Hoy                ${dolares(r.hoy.coste)}   ${r.hoy.tokens.toLocaleString("es-ES")} tokens
  Este mes           ${dolares(r.mes.coste)}   ${r.mes.tokens.toLocaleString("es-ES")} tokens
  Media por persona  ${dolares(r.mediaPorPersona)}   (${r.conversaciones} personas)`);
const previstas = Number(process.argv[2]);
if (previstas > 0) {
  console.log(r.conversaciones ? `  Con ${previstas} al mes    ${dolares(r.mediaPorPersona * previstas)}` : "  Haz antes unas conversaciones de ensayo para poder calcular la previsión.");
}
if (r.sinPrecio) console.log(`  Faltan ${r.sinPrecio} llamadas: no conozco el precio de ese modelo (src/precios.ts).`);
console.log("\n  Es una estimación de la API de Claude. Vercel, Neon, Zernio y Meta van aparte.\n");

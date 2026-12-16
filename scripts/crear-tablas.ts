/** Crea las tablas en Neon a partir de db/esquema.sql: npm run db:crear */
import { neon } from "@neondatabase/serverless";
import { readFileSync } from "node:fs";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Falta DATABASE_URL en .env.local (cópiala de Neon → Connect).");
  process.exit(1);
}
const sql = neon(url);
const sentencias = readFileSync("db/esquema.sql", "utf8")
  .replace(/--.*$/gm, "")
  .split(";")
  .map((s) => s.trim())
  .filter(Boolean);
try {
  for (const s of sentencias) await sql.query(s);
} catch (e) {
  console.error(`No se ha podido usar Neon: ${(e as Error).message}\nCopia otra vez la dirección en Neon (Connect) y pégala en la página de la guía.`);
  process.exit(1);
}
console.log(`Listo: ${sentencias.length} sentencias ejecutadas en Neon.`);

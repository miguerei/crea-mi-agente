// Primer paso tras descargar la plantilla: npm run preparar
// Deja la carpeta desconectada de GitHub y lista para guiar a la persona.
import { chmodSync, copyFileSync, existsSync } from "node:fs";
import path from "node:path";
import { guardarEstado, leerEstado, RAIZ } from "../guia/comun.mjs";
import { proteger } from "../guia/proteger.mjs";

const [mayor, menor] = process.versions.node.split(".").map(Number);
if (mayor < 20 || (mayor === 20 && menor < 12)) {
  console.error(`Tienes Node ${process.versions.node}. Instala la versión LTS de https://nodejs.org y vuelve a empezar.`);
  process.exit(1);
}

console.log(proteger() ? "✔ Carpeta desconectada de GitHub y subidas bloqueadas." : "✔ Esta carpeta no usa GitHub.");

if (!existsSync(path.join(RAIZ, ".env.local"))) {
  copyFileSync(path.join(RAIZ, ".env.example"), path.join(RAIZ, ".env.local"));
  chmodSync(path.join(RAIZ, ".env.local"), 0o600); // solo lo lee su dueño
  console.log("✔ Creado .env.local, donde se guardan tus claves. Solo viajarán a tu cuenta de Vercel al desplegar.");
}
guardarEstado(leerEstado());
console.log("✔ Listo. Abre la escalera con: npm run guia\n");

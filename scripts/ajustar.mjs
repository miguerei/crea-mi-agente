// Cambia un ajuste que no es secreto: npm run ajustar -- HORARIO_INICIO=10 EMAIL_RESPONSABLE=yo@ejemplo.com
import { AJUSTES, guardarEnv } from "../guia/comun.mjs";

const pares = process.argv.slice(2);
if (!pares.length) console.log(`Ajustes disponibles:\n  ${AJUSTES.join("\n  ")}`);
for (const par of pares) {
  const corte = par.indexOf("=");
  const nombre = par.slice(0, corte);
  if (corte < 1 || !AJUSTES.includes(nombre)) {
    console.error(`«${corte < 1 ? "…" : nombre}» no es un ajuste. Las claves se pegan en la página de la guía, no aquí.`);
    process.exit(1);
  }
  try {
    guardarEnv(nombre, par.slice(corte + 1));
    console.log(`✔ ${nombre} guardado.`);
  } catch (e) {
    console.error(`${nombre}: ${e.message}`);
    process.exit(1);
  }
}

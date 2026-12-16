// Mueve la escalera: node guia/paso.mjs 3 "Pega tu clave en la página" [--agente Lola] [--trabajo "Reservar mesas"]
//                    node guia/paso.mjs fin "Tu agente ya responde"     ·     node guia/paso.mjs (solo mira)
import { parseArgs } from "node:util";
import { guardarEstado, leerEstado, pareceClave, PASOS } from "./comun.mjs";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { agente: { type: "string" }, trabajo: { type: "string" } },
});
const [donde, frase] = positionals;
if ([frase, values.agente, values.trabajo].some((t) => t && pareceClave(t))) {
  console.error("Ese texto parece una clave. Las claves solo se pegan en la página de la guía.");
  process.exit(1);
}
let e = leerEstado();
if (donde) {
  const fin = donde === "fin";
  const paso = fin ? PASOS.length : Number(donde);
  if (!PASOS.some((p) => p.id === paso)) {
    console.error(`El paso va de 1 a ${PASOS.length}, o «fin».`);
    process.exit(1);
  }
  e = guardarEstado({ ...values, paso, terminado: fin, frase: frase ?? "" });
}

const ancho = 4;
console.log("");
for (const p of [...PASOS].reverse()) {
  const hecho = p.id < e.paso || e.terminado;
  const marca = hecho ? "✔" : p.id === e.paso ? "▶" : "·";
  console.log(" ".repeat((p.id - 1) * ancho) + `┌─ ${marca} ${p.id}. ${p.nombre}${p.id === e.paso && !e.terminado ? "   ← estás aquí" : ""}`);
}
if (e.frase) console.log(`\n${e.frase}`);
console.log("");

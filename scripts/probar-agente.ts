/**
 * Habla con tu agente desde la terminal, sin WhatsApp: npm run probar
 * Usa tus variables de .env.local. Lo que falte se simula (verás "(simulado)" en pantalla).
 */
import { createInterface } from "node:readline";
import { runAgent } from "../src/agent/agent";
import { estadoConfiguracion } from "../src/config";
import { resumenUsos } from "../src/db";
import { dolares } from "../src/precios";

const rl = createInterface({ input: process.stdin, output: process.stdout });
console.log("\nCrea mi agente · prueba en la terminal (escribe «salir» para terminar)\n");
for (const [pieza, ok] of Object.entries(estadoConfiguracion())) console.log(`  ${ok ? "✔" : "○"} ${pieza}${ok ? "" : " (simulado)"}`);
console.log("");

const ctx = { canal: "terminal" as const, telefono: "+34000000000", nombre: "Prueba", conversacionId: "prueba-terminal" };
let abierto = true; // al recibir el texto de golpe (una IA, un archivo), la entrada se cierra antes de acabar
rl.on("close", () => { abierto = false; });
rl.setPrompt("Tú: ");
rl.prompt();
for await (const linea of rl) {
  const texto = linea.trim();
  if (["salir", "exit", "q"].includes(texto.toLowerCase())) break;
  if (texto) {
    const antes = await resumenUsos();
    console.log(`\nAgente: ${await runAgent(texto, ctx)}`);
    const ahora = await resumenUsos();
    console.log(`        (${ahora.hoy.tokens - antes.hoy.tokens} tokens, ${dolares(ahora.hoy.coste - antes.hoy.coste)} estimados)\n`);
  }
  if (abierto) rl.prompt();
}
rl.close();

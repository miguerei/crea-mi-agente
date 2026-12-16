/** Borra todo lo de una persona: npm run borrar-persona -- +34600000000 --confirmar */
import { borrarPersona } from "../src/db";

const [telefono, confirmar] = process.argv.slice(2);
if (!telefono) console.log("Escribe el teléfono o el identificador de la persona.");
else if (confirmar !== "--confirmar") console.log(`Se borrarán para siempre los mensajes, las citas y la ficha de ${telefono}.\nSi es lo que quieres, añade --confirmar`);
else {
  const r = await borrarPersona(telefono);
  console.log(`Borrado: ${r.mensajes} mensajes, ${r.citas} citas y ${r.leads} fichas. Borra aparte lo que haya en Google y en Zernio.`);
}

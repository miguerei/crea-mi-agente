/**
 * runAgent · el cerebro.
 * Recibe un mensaje, carga las instrucciones (agentes/*.md) y el historial (Neon),
 * pregunta a Claude, ejecuta las herramientas que Claude pida y devuelve la respuesta.
 */
import Anthropic from "@anthropic-ai/sdk";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { config, log } from "../config";
import { contarMensajeDeHoy, guardarMensaje, guardarUso, historial } from "../db";
import { enviarEmail } from "../canales/zernio";
import { costeDe } from "../precios";
import { legible } from "../tiempo";
import { herramientas, porNombre, type Contexto } from "./herramientas";

const MAX_PASOS = 6; // vueltas máximas de herramientas por mensaje
const MAX_CARACTERES = 4000; // lo que pase de aquí no se lee
const CON_RESPALDO = ["claude-opus-5-5", "claude-sonnet-5-5", "claude-fable-5-2"];

let instruccionesEnCache: string | null = null;

const CANALES = { whatsapp: "por WhatsApp", web: "en el chat de la web", terminal: "en un ensayo" };

/** Junta todos los .md de la carpeta agentes/ en orden alfabético. */
export async function cargarInstrucciones(): Promise<string> {
  if (instruccionesEnCache) return instruccionesEnCache;
  const carpeta = path.join(process.cwd(), "agentes");
  const archivos = (await readdir(carpeta)).filter((f) => f.endsWith(".md")).sort();
  const textos = await Promise.all(archivos.map((f) => readFile(path.join(carpeta, f), "utf8")));
  instruccionesEnCache = textos.join("\n\n---\n\n");
  return instruccionesEnCache;
}

/**
 * Dos bloques: las instrucciones, que no cambian y se guardan en la caché de Claude (más barato),
 * y el contexto, que cambia en cada conversación.
 */
function sistema(instrucciones: string, ctx: Contexto): Anthropic.Beta.BetaTextBlockParam[] {
  const contexto = `# Contexto de esta conversación
- Ahora es ${legible(new Date())} (zona horaria ${config.negocio.zonaHoraria}).
- Hablas ${CANALES[ctx.canal]} con ${ctx.nombre ?? "una persona cuyo nombre aún no sabes"}.
- Escribe como en un chat: mensajes cortos, sin títulos ni tablas, máximo un emoji.`;
  return [
    { type: "text", text: instrucciones, cache_control: { type: "ephemeral" } },
    { type: "text", text: contexto },
  ];
}

export async function runAgent(texto: string, ctx: Contexto): Promise<string> {
  texto = texto.slice(0, MAX_CARACTERES);
  await guardarMensaje(ctx.telefono, "user", texto);

  // Límite diario: al superarlo no se llama a Claude, así que no se gasta nada más.
  const hoy = await contarMensajeDeHoy();
  if (hoy > config.limiteMensajesDia) {
    if (hoy === config.limiteMensajesDia + 1) {
      await enviarEmail("Tu agente ha llegado al límite de hoy", `Ha contestado ${config.limiteMensajesDia} mensajes y no responderá más hasta mañana. Puedes subirlo con LIMITE_MENSAJES_DIA.`)
        .catch((e) => log("No se pudo avisar del límite:", e));
    }
    const aviso = "Ahora mismo no puedo atenderte por aquí. Dejo tu mensaje guardado para el equipo.";
    await guardarMensaje(ctx.telefono, "assistant", aviso);
    return aviso;
  }

  if (!config.claude.apiKey) {
    const demo = "Hola 👋 Soy el agente en modo demostración: falta ANTHROPIC_API_KEY para que piense de verdad.";
    await guardarMensaje(ctx.telefono, "assistant", demo);
    return demo;
  }

  const cliente = new Anthropic({ apiKey: config.claude.apiKey });
  const instrucciones = await cargarInstrucciones();
  const anteriores = await historial(ctx.telefono, 20);

  // Solo el texto de turnos anteriores; el mensaje nuevo ya está al final del historial.
  const mensajes: Anthropic.Beta.BetaMessageParam[] = anteriores.map((m) => ({ role: m.rol, content: m.texto }));
  while (mensajes.length && mensajes[0].role !== "user") mensajes.shift();

  const respaldo = CON_RESPALDO.includes(config.claude.modelo)
    ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
    : {};

  let respuesta = "";
  try {
    for (let paso = 0; paso < MAX_PASOS; paso++) {
      const r = await cliente.beta.messages.create({
        model: config.claude.modelo,
        max_tokens: 2000,
        system: sistema(instrucciones, ctx),
        messages: mensajes,
        tools: herramientas.map((h) => h.definicion),
        output_config: { effort: "medium" },
        ...respaldo,
      });

      // Cada llamada cuenta, también las de herramientas. Si falla el registro, el agente sigue.
      await guardarUso({
        telefono: ctx.telefono,
        canal: ctx.canal,
        modelo: r.model,
        entrada: r.usage.input_tokens,
        salida: r.usage.output_tokens,
        cacheLeida: r.usage.cache_read_input_tokens ?? 0,
        cacheEscrita: r.usage.cache_creation_input_tokens ?? 0,
        coste: costeDe(r.model, r.usage),
      }).catch((e) => log("No se pudo guardar el gasto:", e));

      if (r.stop_reason === "refusal") {
        respuesta = "Prefiero no responder a eso. Si quieres, le paso tu mensaje a una persona del equipo.";
        break;
      }

      const textos = r.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text").map((b) => b.text);
      if (r.stop_reason !== "tool_use") {
        respuesta = textos.join("\n").trim();
        break;
      }

      // Claude pide herramientas: las ejecutamos y le devolvemos el resultado.
      mensajes.push({ role: "assistant", content: r.content });
      const resultados: Anthropic.Beta.BetaToolResultBlockParam[] = [];
      for (const bloque of r.content) {
        if (bloque.type !== "tool_use") continue;
        const h = porNombre.get(bloque.name);
        let salida: string;
        let error = false;
        try {
          salida = h ? await h.ejecutar(bloque.input, ctx) : `No existe la herramienta ${bloque.name}.`;
        } catch (e) {
          error = true;
          salida = `Error al ejecutar ${bloque.name}: ${(e as Error).message}`;
          log(salida);
        }
        log(`herramienta ${bloque.name} →`, salida);
        resultados.push({ type: "tool_result", tool_use_id: bloque.id, content: salida, is_error: error });
      }
      mensajes.push({ role: "user", content: resultados });
    }
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) log("La clave de Claude no es válida (ANTHROPIC_API_KEY).");
    else if (e instanceof Anthropic.RateLimitError) log("Claude: límite de uso alcanzado, inténtalo en un momento.");
    else if (e instanceof Anthropic.NotFoundError) log(`Claude: el modelo ${config.claude.modelo} no existe o no tienes acceso.`);
    else log("Error llamando a Claude:", e);
    respuesta = "Perdona, he tenido un problema técnico. Te respondo en un momento.";
  }

  if (!respuesta) respuesta = "Perdona, no he podido terminar. ¿Me lo repites con otras palabras?";
  await guardarMensaje(ctx.telefono, "assistant", respuesta);
  return respuesta;
}

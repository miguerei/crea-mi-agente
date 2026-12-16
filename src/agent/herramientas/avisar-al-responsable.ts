import { enviarEmail } from "../../canales/zernio";
import type { Herramienta } from "./tipos";

/** Pasa la conversación a una persona del equipo cuando el agente no debe seguir solo. */
export const avisarAlResponsable: Herramienta = {
  definicion: {
    name: "avisar_al_responsable",
    description:
      "Envía un email al responsable del negocio. Úsala cuando la persona pida hablar con alguien, " +
      "tenga una queja, pregunte algo que no sabes o haya una oportunidad importante.",
    input_schema: {
      type: "object",
      properties: {
        motivo: { type: "string", description: "Por qué avisas, en una frase" },
        resumen: { type: "string", description: "Resumen de la conversación y qué necesita la persona" },
      },
      required: ["motivo", "resumen"],
    },
  },
  async ejecutar(e: { motivo: string; resumen: string }, ctx) {
    const ok = await enviarEmail(
      `Te necesita un cliente: ${e.motivo}`,
      `${e.resumen}\n\nContacto: ${ctx.nombre ?? "sin nombre"} · ${ctx.canal === "web" ? "Chat web" : `WhatsApp ${ctx.telefono}`}`,
    );
    return ok ? "Aviso enviado al responsable." : "No se pudo enviar el aviso. Dile a la persona que el equipo le escribirá pronto.";
  },
};

import { guardarLead as guardar, obtenerLead } from "../../db";
import { anadirFilaCRM, sheetsConfigurado } from "../../integraciones/google";
import { dateALocal } from "../../tiempo";
import type { Herramienta } from "./tipos";

/** Guarda lo que el agente va sabiendo de la persona (memoria + CRM en Google Sheets si está conectado). */
export const guardarLead: Herramienta = {
  definicion: {
    name: "guardar_lead",
    description:
      "Guarda o actualiza los datos de la persona en el CRM: nombre, email, qué busca y en qué punto está. " +
      "Úsala en cuanto sepas algo nuevo y útil de ella.",
    input_schema: {
      type: "object",
      properties: {
        nombre: { type: "string" },
        email: { type: "string" },
        interes: { type: "string", description: "Qué necesita, en una frase" },
        estado: { type: "string", enum: ["nuevo", "cualificado", "cliente", "descartado"] },
        notas: { type: "string", description: "Cualquier detalle útil para el equipo" },
      },
    },
  },
  async ejecutar(e: { nombre?: string; email?: string; interes?: string; estado?: string; notas?: string }, ctx) {
    // Si ya tiene cita o es cliente, no lo volvemos a marcar como prospecto (evita seguimientos sobrantes).
    const actual = await obtenerLead(ctx.telefono);
    if (e.estado && ["cita", "cliente"].includes(actual?.estado ?? "") && ["nuevo", "cualificado"].includes(e.estado)) {
      e = { ...e, estado: undefined };
    }
    await guardar({ telefono: ctx.telefono, ...e });
    if (sheetsConfigurado() && e.estado) {
      await anadirFilaCRM([dateALocal(new Date()), ctx.telefono, e.nombre ?? ctx.nombre ?? "", e.email ?? "", e.interes ?? "", e.estado, e.notas ?? ""]);
    }
    return "Datos guardados.";
  },
};

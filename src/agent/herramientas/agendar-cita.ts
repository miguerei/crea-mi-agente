import { config, log } from "../../config";
import { guardarCita, guardarLead } from "../../db";
import { enviarEmail } from "../../canales/zernio";
import { calendarConfigurado, crearEvento, ocupado } from "../../integraciones/google";
import { horaYDia, legible, localADate } from "../../tiempo";
import type { Herramienta } from "./tipos";

/** Reserva la cita en Google Calendar, la guarda en la memoria y avisa al responsable. */
export const agendarCita: Herramienta = {
  definicion: {
    name: "agendar_cita",
    description:
      "Reserva una cita en el calendario del negocio. Úsala solo cuando la persona haya confirmado " +
      "día y hora, y después de comprobar que el hueco está libre con consultar_disponibilidad.",
    input_schema: {
      type: "object",
      properties: {
        inicio: { type: "string", description: "Fecha y hora local de inicio, formato AAAA-MM-DDTHH:MM" },
        nombre: { type: "string", description: "Nombre de la persona" },
        motivo: { type: "string", description: "De qué es la cita, en una frase" },
        email: { type: "string", description: "Email de la persona, si lo ha dado" },
      },
      required: ["inicio", "nombre", "motivo"],
    },
  },
  async ejecutar(e: { inicio: string; nombre: string; motivo: string; email?: string }, ctx) {
    const inicio = localADate(e.inicio);
    if (Number.isNaN(inicio.getTime())) return "Fecha no válida. Usa AAAA-MM-DDTHH:MM.";
    const fin = new Date(inicio.getTime() + config.negocio.duracionCitaMinutos * 60000);

    const { hora, minuto, dia } = horaYDia(inicio);
    const minutos = hora * 60 + minuto;
    if (inicio.getTime() < Date.now()) return "Esa hora ya ha pasado. Propón otra.";
    if (dia === 0 || dia === 6 || minutos < config.negocio.horarioInicio * 60 ||
        minutos + config.negocio.duracionCitaMinutos > config.negocio.horarioFin * 60) {
      return `Fuera del horario de citas (lunes a viernes de ${config.negocio.horarioInicio}:00 a ${config.negocio.horarioFin}:00).`;
    }

    let eventoId: string | null = null;
    if (calendarConfigurado()) {
      const choques = await ocupado(inicio, fin);
      if (choques.length) return "Ese hueco ya está ocupado. Consulta la disponibilidad otra vez.";
      eventoId = await crearEvento({
        inicio, fin,
        titulo: `Cita con ${e.nombre}`,
        descripcion: `${e.motivo}\nWhatsApp: ${ctx.telefono}${e.email ? `\nEmail: ${e.email}` : ""}\n(Reservada por el agente)`,
      });
    } else {
      log(`(simulado) Calendar: cita con ${e.nombre} el ${legible(inicio)}`);
    }

    await guardarCita({ telefono: ctx.telefono, inicio: inicio.toISOString(), fin: fin.toISOString(), motivo: e.motivo, evento_calendar_id: eventoId });
    await guardarLead({ telefono: ctx.telefono, nombre: e.nombre, email: e.email, estado: "cita" });
    await enviarEmail(
      `Nueva cita: ${e.nombre}, ${legible(inicio)}`,
      `El agente ha reservado una cita.\n\nQuién: ${e.nombre}\nCuándo: ${legible(inicio)}\nMotivo: ${e.motivo}\nWhatsApp: ${ctx.telefono}${e.email ? `\nEmail: ${e.email}` : ""}`,
    );
    return `Cita confirmada el ${legible(inicio)}${calendarConfigurado() ? "" : " (simulada: Google Calendar aún no está conectado)"}.`;
  },
};

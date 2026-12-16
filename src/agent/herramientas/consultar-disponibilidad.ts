import { config } from "../../config";
import { calendarConfigurado, ocupado } from "../../integraciones/google";
import { dateALocal, horaYDia, legible, localADate } from "../../tiempo";
import type { Herramienta } from "./tipos";

/** Huecos libres de un día, dentro del horario del negocio (lunes a viernes). */
export const consultarDisponibilidad: Herramienta = {
  definicion: {
    name: "consultar_disponibilidad",
    description:
      "Devuelve los huecos libres para una cita en un día concreto, en la hora local del negocio. " +
      "Úsala siempre antes de proponer o agendar una cita.",
    input_schema: {
      type: "object",
      properties: { fecha: { type: "string", description: "Día en formato AAAA-MM-DD" } },
      required: ["fecha"],
    },
  },
  async ejecutar({ fecha }: { fecha: string }) {
    const { horarioInicio, horarioFin, duracionCitaMinutos } = config.negocio;
    const inicioDia = localADate(`${fecha}T${String(horarioInicio).padStart(2, "0")}:00`);
    const finDia = localADate(`${fecha}T${String(horarioFin).padStart(2, "0")}:00`);
    if (Number.isNaN(inicioDia.getTime())) return "Fecha no válida. Usa el formato AAAA-MM-DD.";

    const { dia } = horaYDia(inicioDia);
    if (dia === 0 || dia === 6) return `El ${legible(inicioDia).split(",")[0]} no hay citas: solo de lunes a viernes.`;

    const tramos = calendarConfigurado() ? await ocupado(inicioDia, finDia) : [];
    const libres: string[] = [];
    for (let t = inicioDia.getTime(); t + duracionCitaMinutos * 60000 <= finDia.getTime(); t += duracionCitaMinutos * 60000) {
      const fin = t + duracionCitaMinutos * 60000;
      const choca = tramos.some((b) => t < +new Date(b.end) && fin > +new Date(b.start));
      if (!choca && t > Date.now() + 3600_000) libres.push(dateALocal(new Date(t)).slice(11));
    }
    const aviso = calendarConfigurado() ? "" : " (calendario simulado: Google Calendar aún no está conectado)";
    return libres.length
      ? `Huecos libres el ${fecha} de ${duracionCitaMinutos} min${aviso}: ${libres.join(", ")}`
      : `No quedan huecos libres el ${fecha}${aviso}.`;
  },
};

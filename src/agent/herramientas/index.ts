import { agendarCita } from "./agendar-cita";
import { avisarAlResponsable } from "./avisar-al-responsable";
import { consultarDisponibilidad } from "./consultar-disponibilidad";
import { guardarLead } from "./guardar-lead";
import type { Herramienta } from "./tipos";

/**
 * Las manos del agente. Añade aquí las tuyas y quita las que no use:
 * cada herramienta de esta lista gasta tokens en todos los mensajes.
 */
export const herramientas: Herramienta[] = [consultarDisponibilidad, agendarCita, guardarLead, avisarAlResponsable];

export const porNombre = new Map(herramientas.map((h) => [h.definicion.name, h]));
export type { Contexto } from "./tipos";

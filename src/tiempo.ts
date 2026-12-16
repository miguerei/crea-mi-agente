/**
 * Fechas en la zona horaria del negocio, sin librerías.
 * El agente trabaja con fechas "locales" (2026-12-17 10:30) y aquí se convierten a UTC.
 */
import { config } from "./config";

const tz = () => config.negocio.zonaHoraria;

/** Diferencia en minutos entre la hora local de la zona y UTC en un instante dado. */
function desfase(instante: Date): number {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: tz(), hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(instante);
  const v = (t: string) => Number(partes.find((p) => p.type === t)?.value);
  const comoUTC = Date.UTC(v("year"), v("month") - 1, v("day"), v("hour"), v("minute"), v("second"));
  return (comoUTC - instante.getTime()) / 60000;
}

/** "2026-12-17T10:30" (hora local del negocio) → Date en UTC. */
export function localADate(local: string): Date {
  const [fecha, hora = "00:00"] = local.replace(" ", "T").split("T");
  const [a, m, d] = fecha.split("-").map(Number);
  const [h, min] = hora.split(":").map(Number);
  const aproximado = new Date(Date.UTC(a, m - 1, d, h, min));
  return new Date(aproximado.getTime() - desfase(aproximado) * 60000);
}

/** Date → texto legible en la zona del negocio, p. ej. "jueves, 17 de diciembre, 10:30". */
export function legible(fecha: Date): string {
  return new Intl.DateTimeFormat("es-ES", {
    timeZone: tz(), weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit",
  }).format(fecha);
}

/** Date → "2026-12-17T10:30" en la zona del negocio. */
export function dateALocal(fecha: Date): string {
  const p = new Intl.DateTimeFormat("sv-SE", {
    timeZone: tz(), year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(fecha);
  return p.replace(" ", "T");
}

/** Hora local (0-23) y día de la semana (0=domingo) de un instante. */
export function horaYDia(fecha: Date): { hora: number; minuto: number; dia: number } {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: tz(), hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23" })
    .formatToParts(fecha);
  const dias = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return {
    hora: Number(p.find((x) => x.type === "hour")?.value),
    minuto: Number(p.find((x) => x.type === "minute")?.value),
    dia: dias.indexOf(p.find((x) => x.type === "weekday")?.value ?? ""),
  };
}

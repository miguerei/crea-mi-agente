/**
 * La memoria del agente.
 * - Con DATABASE_URL: Neon Postgres (persistente, gratis para empezar).
 * - Sin DATABASE_URL: memoria en el proceso (solo para probar en local; se borra al reiniciar).
 */
import { neon } from "@neondatabase/serverless";
import { config, log } from "../config";

export type Rol = "user" | "assistant";
export type Lead = {
  telefono: string;
  nombre?: string | null;
  email?: string | null;
  interes?: string | null;
  estado?: string | null;
  notas?: string | null;
  conversacion_id?: string | null;
  ultimo_entrante_en?: string | null;
  seguimiento_enviado_en?: string | null;
};
export type Cita = {
  id: number;
  telefono: string;
  inicio: string;
  fin: string;
  motivo: string | null;
  evento_calendar_id: string | null;
};

/** Una llamada a Claude. coste: dólares estimados, o null si no conocemos el precio del modelo. */
export type Uso = {
  telefono: string;
  canal: string;
  modelo: string;
  entrada: number;
  salida: number;
  cacheLeida: number;
  cacheEscrita: number;
  coste: number | null;
};

const sql = config.db.url ? neon(config.db.url) : null;

// ── Modo simulado (sin base de datos) ──────────────────────────
const mem = {
  leads: new Map<string, Lead>(),
  mensajes: [] as { telefono: string; rol: Rol; texto: string; creado_en: string }[],
  citas: [] as (Cita & { recordatorio_enviado: boolean })[],
  eventos: new Set<string>(),
  usos: [] as (Uso & { creado_en: number })[],
  contador: { dia: "", n: 0 },
};
if (!sql) log("Sin DATABASE_URL: la memoria es temporal (modo simulado).");

/** Devuelve true si el evento es nuevo; false si ya lo habíamos procesado. */
export async function marcarEventoProcesado(id: string): Promise<boolean> {
  if (!sql) {
    if (mem.eventos.has(id)) return false;
    mem.eventos.add(id);
    return true;
  }
  const filas = await sql`INSERT INTO eventos_procesados (id) VALUES (${id})
                          ON CONFLICT (id) DO NOTHING RETURNING id`;
  return filas.length > 0;
}

export async function guardarMensaje(telefono: string, rol: Rol, texto: string) {
  if (!sql) {
    mem.mensajes.push({ telefono, rol, texto, creado_en: new Date().toISOString() });
    return;
  }
  await sql`INSERT INTO mensajes (telefono, rol, texto) VALUES (${telefono}, ${rol}, ${texto})`;
}

/** Últimos mensajes de una persona, del más antiguo al más reciente. */
export async function historial(telefono: string, limite = 20): Promise<{ rol: Rol; texto: string }[]> {
  if (!sql) {
    return mem.mensajes.filter((m) => m.telefono === telefono).slice(-limite).map(({ rol, texto }) => ({ rol, texto }));
  }
  const filas = (await sql`SELECT rol, texto FROM mensajes WHERE telefono = ${telefono}
                           ORDER BY creado_en DESC, id DESC LIMIT ${limite}`) as { rol: Rol; texto: string }[];
  return filas.reverse();
}

export async function obtenerLead(telefono: string): Promise<Lead | null> {
  if (!sql) return mem.leads.get(telefono) ?? null;
  const filas = (await sql`SELECT * FROM leads WHERE telefono = ${telefono}`) as Lead[];
  return filas[0] ?? null;
}

/** Crea o actualiza un lead. Solo cambia los campos que le pases. */
export async function guardarLead(datos: Lead) {
  if (!sql) {
    const previo = mem.leads.get(datos.telefono) ?? { telefono: datos.telefono, estado: "nuevo" };
    const limpio = Object.fromEntries(Object.entries(datos).filter(([, v]) => v !== undefined && v !== null && v !== ""));
    mem.leads.set(datos.telefono, { ...previo, ...limpio });
    return;
  }
  await sql`
    INSERT INTO leads (telefono, nombre, email, interes, estado, notas, conversacion_id, ultimo_entrante_en)
    VALUES (${datos.telefono}, ${datos.nombre ?? null}, ${datos.email ?? null}, ${datos.interes ?? null},
            ${datos.estado ?? "nuevo"}, ${datos.notas ?? null}, ${datos.conversacion_id ?? null},
            ${datos.ultimo_entrante_en ?? null})
    ON CONFLICT (telefono) DO UPDATE SET
      nombre             = COALESCE(NULLIF(EXCLUDED.nombre, ''), leads.nombre),
      email              = COALESCE(NULLIF(EXCLUDED.email, ''), leads.email),
      interes            = COALESCE(NULLIF(EXCLUDED.interes, ''), leads.interes),
      estado             = CASE WHEN ${datos.estado ?? null}::text IS NULL THEN leads.estado ELSE EXCLUDED.estado END,
      notas              = COALESCE(NULLIF(EXCLUDED.notas, ''), leads.notas),
      conversacion_id    = COALESCE(EXCLUDED.conversacion_id, leads.conversacion_id),
      ultimo_entrante_en = COALESCE(EXCLUDED.ultimo_entrante_en, leads.ultimo_entrante_en),
      actualizado_en     = now()`;
}

export async function guardarCita(c: Omit<Cita, "id">) {
  if (!sql) {
    mem.citas.push({ ...c, id: mem.citas.length + 1, recordatorio_enviado: false });
    return;
  }
  await sql`INSERT INTO citas (telefono, inicio, fin, motivo, evento_calendar_id)
            VALUES (${c.telefono}, ${c.inicio}, ${c.fin}, ${c.motivo}, ${c.evento_calendar_id})`;
}

/** Citas que empiezan en las próximas `horas` y aún no tienen recordatorio. */
export async function citasParaRecordar(horas = 24): Promise<Cita[]> {
  const ahora = Date.now();
  const limite = ahora + horas * 3600_000;
  if (!sql) {
    return mem.citas.filter((c) => !c.recordatorio_enviado && +new Date(c.inicio) > ahora && +new Date(c.inicio) <= limite);
  }
  return (await sql`SELECT id, telefono, inicio, fin, motivo, evento_calendar_id FROM citas
                    WHERE recordatorio_enviado = false
                      AND inicio > now() AND inicio <= now() + make_interval(hours => ${horas})`) as Cita[];
}

export async function marcarRecordatorioEnviado(id: number) {
  if (!sql) {
    const c = mem.citas.find((x) => x.id === id);
    if (c) c.recordatorio_enviado = true;
    return;
  }
  await sql`UPDATE citas SET recordatorio_enviado = true WHERE id = ${id}`;
}

/** Leads sin cita que no escriben desde hace más de `horas` y aún no tienen seguimiento. */
export async function prospectosSinRespuesta(horas = 20): Promise<Lead[]> {
  const corte = Date.now() - horas * 3600_000;
  if (!sql) {
    return [...mem.leads.values()].filter(
      (l) => ["nuevo", "cualificado"].includes(l.estado ?? "nuevo") && !l.seguimiento_enviado_en &&
        l.ultimo_entrante_en && +new Date(l.ultimo_entrante_en) < corte,
    );
  }
  return (await sql`SELECT * FROM leads
                    WHERE estado IN ('nuevo', 'cualificado') AND seguimiento_enviado_en IS NULL
                      AND ultimo_entrante_en < now() - make_interval(hours => ${horas})`) as Lead[];
}

export async function marcarSeguimientoEnviado(telefono: string) {
  if (!sql) {
    const l = mem.leads.get(telefono);
    if (l) l.seguimiento_enviado_en = new Date().toISOString();
    return;
  }
  await sql`UPDATE leads SET seguimiento_enviado_en = now() WHERE telefono = ${telefono}`;
}

export async function resumenDelDia() {
  if (!sql) {
    const hace24 = Date.now() - 24 * 3600_000;
    const leads = [...mem.leads.values()];
    return {
      leadsNuevos: leads.filter((l) => l.ultimo_entrante_en && +new Date(l.ultimo_entrante_en) > hace24).length,
      citasProximas: mem.citas.filter((c) => +new Date(c.inicio) > Date.now()).length,
    };
  }
  const [a] = (await sql`SELECT count(*)::int AS n FROM leads WHERE creado_en > now() - interval '24 hours'`) as { n: number }[];
  const [b] = (await sql`SELECT count(*)::int AS n FROM citas WHERE inicio > now()`) as { n: number }[];
  return { leadsNuevos: a.n, citasProximas: b.n };
}

export const hayBaseDeDatos = () => Boolean(sql);

// ── Gasto y límite diario ──────────────────────────────────────

const diaLocal = () => new Intl.DateTimeFormat("en-CA", { timeZone: config.negocio.zonaHoraria }).format(new Date());

/** Suma un mensaje a los de hoy y devuelve cuántos van. */
export async function contarMensajeDeHoy(): Promise<number> {
  const dia = diaLocal();
  if (!sql) {
    mem.contador = mem.contador.dia === dia ? { dia, n: mem.contador.n + 1 } : { dia, n: 1 };
    return mem.contador.n;
  }
  const [f] = (await sql`INSERT INTO mensajes_por_dia (dia, n) VALUES (${dia}, 1)
                         ON CONFLICT (dia) DO UPDATE SET n = mensajes_por_dia.n + 1 RETURNING n`) as { n: number }[];
  return f.n;
}

export async function guardarUso(u: Uso) {
  if (!sql) {
    mem.usos.push({ ...u, creado_en: Date.now() });
    return;
  }
  await sql`INSERT INTO usos (telefono, canal, modelo, entrada, salida, cache_leida, cache_escrita, coste)
            VALUES (${u.telefono}, ${u.canal}, ${u.modelo}, ${u.entrada}, ${u.salida}, ${u.cacheLeida}, ${u.cacheEscrita}, ${u.coste})`;
}

export type DiaDeGasto = { dia: string; tokens: number; coste: number; sinPrecio: number };
const tokensDe = (u: Uso) => u.entrada + u.salida + u.cacheLeida + u.cacheEscrita;

/** Gasto de hoy, de este mes y por días (zona horaria del negocio), con la media por conversación. */
export async function resumenUsos() {
  const zona = config.negocio.zonaHoraria;
  const hoy = diaLocal();
  const inicioMes = `${hoy.slice(0, 7)}-01`;
  let dias: DiaDeGasto[];
  let conversaciones: number;

  if (!sql) {
    const mapa = new Map<string, DiaDeGasto>();
    for (const u of mem.usos) {
      const dia = new Intl.DateTimeFormat("en-CA", { timeZone: zona }).format(u.creado_en);
      if (dia < inicioMes) continue;
      const d = mapa.get(dia) ?? { dia, tokens: 0, coste: 0, sinPrecio: 0 };
      mapa.set(dia, { dia, tokens: d.tokens + tokensDe(u), coste: d.coste + (u.coste ?? 0), sinPrecio: d.sinPrecio + (u.coste === null ? 1 : 0) });
    }
    dias = [...mapa.values()];
    conversaciones = new Set(mem.usos.map((u) => u.telefono)).size;
  } else {
    dias = (await sql`
      SELECT to_char(creado_en AT TIME ZONE ${zona}, 'YYYY-MM-DD') AS dia,
             sum(entrada + salida + cache_leida + cache_escrita)::float8 AS tokens,
             coalesce(sum(coste), 0)::float8 AS coste,
             count(*) FILTER (WHERE coste IS NULL)::int AS "sinPrecio"
      FROM usos WHERE creado_en >= (${inicioMes}::date::timestamp AT TIME ZONE ${zona})
      GROUP BY 1 ORDER BY 1`) as DiaDeGasto[];
    const [c] = (await sql`SELECT count(DISTINCT telefono)::int AS n FROM usos
                           WHERE creado_en >= (${inicioMes}::date::timestamp AT TIME ZONE ${zona})`) as { n: number }[];
    conversaciones = c.n;
  }

  const total = (l: DiaDeGasto[]) => ({ tokens: l.reduce((n, d) => n + d.tokens, 0), coste: l.reduce((n, d) => n + d.coste, 0) });
  const mes = total(dias);
  return {
    hoy: total(dias.filter((d) => d.dia === hoy)),
    mes,
    dias,
    conversaciones,
    mediaPorPersona: conversaciones ? mes.coste / conversaciones : 0,
    sinPrecio: dias.reduce((n, d) => n + d.sinPrecio, 0),
  };
}

/** Borra todo lo que se guarda de una persona (derecho de supresión del RGPD). Las cifras de gasto se quedan sin su nombre. */
export async function borrarPersona(telefono: string) {
  if (!sql) throw new Error("Hace falta DATABASE_URL.");
  const [mensajes, citas, leads] = await sql.transaction([
    sql`DELETE FROM mensajes WHERE telefono = ${telefono} RETURNING 1`,
    sql`DELETE FROM citas WHERE telefono = ${telefono} RETURNING 1`,
    sql`DELETE FROM leads WHERE telefono = ${telefono} RETURNING 1`,
    sql`UPDATE usos SET telefono = 'borrado' WHERE telefono = ${telefono}`,
  ]);
  return { mensajes: mensajes.length, citas: citas.length, leads: leads.length };
}

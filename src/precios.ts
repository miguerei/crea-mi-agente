/**
 * Precios de la API de Claude, en dólares por millón de tokens.
 * Revisados el 16 de diciembre de 2026 en https://platform.claude.com/docs/en/about-claude/pricing
 * Si cambian, actualízalos aquí. El gasto que se muestra es una estimación: la factura es la de la consola de Claude.
 */
type Precio = { entrada: number; salida: number; cacheLeida: number; cacheEscrita: number };

const PRECIOS: Record<string, Precio> = {
  "claude-haiku-5-5": { entrada: 0.1, salida: 0.5, cacheLeida: 0.01, cacheEscrita: 0.125 },
  "claude-sonnet-5-5": { entrada: 2, salida: 10, cacheLeida: 0.1, cacheEscrita: 2.5 },
  "claude-opus-5-5": { entrada: 4, salida: 20, cacheLeida: 0.2, cacheEscrita: 5 },
};

type Uso = {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens: number | null;
  cache_creation_input_tokens: number | null;
};

/** Coste estimado de una llamada, o null si no conocemos el precio del modelo. */
export function costeDe(modelo: string, u: Uso): number | null {
  const p = PRECIOS[modelo];
  if (!p) return null;
  const leida = u.cache_read_input_tokens ?? 0;
  const escrita = u.cache_creation_input_tokens ?? 0;
  // Haiku 5.5 cuesta cinco veces más cuando el mensaje pasa de 100.000 tokens.
  const factor = modelo === "claude-haiku-5-5" && u.input_tokens + leida + escrita > 100_000 ? 5 : 1;
  return (factor * (u.input_tokens * p.entrada + u.output_tokens * p.salida + leida * p.cacheLeida + escrita * p.cacheEscrita)) / 1_000_000;
}

export const dolares = (n: number) =>
  `${n.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: n > 0 && n < 0.1 ? 4 : 2 })} $`;

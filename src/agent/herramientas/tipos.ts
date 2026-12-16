import type Anthropic from "@anthropic-ai/sdk";

/** Lo que el agente sabe de la persona con la que habla. */
export type Contexto = {
  canal: "whatsapp" | "web" | "terminal";
  telefono: string;
  nombre: string | null;
  conversacionId: string | null;
};

/**
 * Una herramienta = una definición (lo que Claude ve) + una función (lo que hace tu código).
 * Para añadir una nueva: copia un archivo de esta carpeta y regístrala en index.ts.
 */
export type Herramienta = {
  definicion: Anthropic.Beta.BetaTool;
  ejecutar: (entrada: any, contexto: Contexto) => Promise<string>;
};

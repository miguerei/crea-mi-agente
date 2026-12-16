/**
 * El canal: Zernio conecta tu número de WhatsApp Business (Meta) con este código.
 * - Entrada: Zernio llama a /api/webhooks/zernio con cada mensaje (webhook firmado).
 * - Salida: respondemos con la API de Zernio (POST /v2/messages).
 * Docs: https://docs.zernio.com
 *
 * Sin ZERNIO_API_KEY, los envíos se simulan (se escriben en la consola).
 */
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { config, log } from "../config";

const API = "https://api.zernio.com/v2";

export type MensajeEntrante = {
  eventoId: string;
  conversacionId: string | null;
  telefono: string; // id estable del contacto (su número en E.164 si Zernio lo da)
  nombre: string | null;
  texto: string;
  saliente: boolean; // true si lo enviamos nosotros (hay que ignorarlo)
  cuentaId: string | null;
};

// ── 1. Verificar la firma del webhook ──────────────────────────
/**
 * Comprueba que el webhook viene de verdad de Zernio.
 * Acepta los dos formatos que documenta Zernio:
 *  - v2 (Standard Webhooks): cabeceras webhook-id, webhook-timestamp, webhook-signature ("v1,<base64>")
 *  - v1: cabecera X-Zernio-Signature (HMAC-SHA256 en hexadecimal del cuerpo)
 * Importante: hay que firmar el cuerpo EXACTO (req.text()), sin parsearlo antes.
 */
export function verificarFirma(cuerpo: string, cabeceras: Headers): boolean {
  const secreto = config.zernio.webhookSecret;
  if (!secreto) {
    if (config.enProduccion) {
      log("Mensaje rechazado: falta ZERNIO_WEBHOOK_SECRET.");
      return false;
    }
    log("Aviso: ZERNIO_WEBHOOK_SECRET vacío, no se verifica la firma (solo para pruebas en local).");
    return true;
  }

  const id = cabeceras.get("webhook-id");
  const marca = cabeceras.get("webhook-timestamp");
  const firmas = cabeceras.get("webhook-signature");
  if (id && marca && firmas) {
    const segundos = Number(marca);
    if (!Number.isFinite(segundos) || Math.abs(Date.now() / 1000 - segundos) > 300) return false;
    const clave = secreto.startsWith("whsec_") ? Buffer.from(secreto.slice(6), "base64") : Buffer.from(secreto, "utf8");
    const esperada = createHmac("sha256", clave).update(`${id}.${marca}.${cuerpo}`).digest("base64");
    return firmas.split(" ").some((f) => {
      const [version, valor] = f.split(",");
      return version === "v1" && valor !== undefined && iguales(valor, esperada);
    });
  }

  const v1 = cabeceras.get("x-zernio-signature");
  if (v1) {
    const esperada = createHmac("sha256", secreto).update(cuerpo).digest("hex");
    return iguales(v1.replace(/^sha256=/, ""), esperada);
  }
  return false;
}

function iguales(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// ── 2. Leer el mensaje del webhook ─────────────────────────────
/**
 * Convierte el JSON del webhook en un MensajeEntrante.
 * Es tolerante a propósito: lee el formato v1 documentado y, si no, busca los mismos
 * campos dentro de data.object (formato v2). Si llega algo que no entiende, devuelve null
 * y deja el JSON en el log para que puedas ajustar este archivo.
 */
export function leerWebhook(json: any, cabeceras: Headers): MensajeEntrante | null {
  const tipo: string = json?.event ?? json?.type ?? "";
  if (tipo && !tipo.startsWith("message.received")) return null; // otros eventos: los ignoramos

  const m = json?.message ?? json?.data?.object?.message ?? json?.data?.object ?? json?.data?.message;
  if (!m) {
    log("Webhook con un formato que no reconozco:", JSON.stringify(json).slice(0, 800));
    return null;
  }
  const remitente = m.sender ?? m.from ?? {};
  const telefono: string | undefined = remitente.phoneNumber ?? remitente.phone ?? remitente.id ?? m.contactId;
  const texto: string = m.text ?? m.body ?? m.content?.text ?? "";
  if (!telefono) {
    log("Webhook sin remitente reconocible:", JSON.stringify(json).slice(0, 800));
    return null;
  }

  return {
    eventoId: json.id ?? cabeceras.get("webhook-id") ?? cabeceras.get("x-zernio-event-id") ?? m.id ?? randomUUID(),
    conversacionId: m.conversationId ?? json?.conversation?.id ?? json?.data?.conversation?.id ?? null,
    telefono: String(telefono),
    nombre: remitente.name ?? null,
    texto: String(texto),
    saliente: m.direction === "outgoing",
    cuentaId: json?.account?.accountId ?? m.accountId ?? null,
  };
}

// ── 3. Responder por WhatsApp ──────────────────────────────────
type Envio = {
  conversacionId?: string | null;
  texto?: string;
  /** Para escribir a alguien fuera de la ventana de 24 h, Meta exige una plantilla aprobada. */
  plantilla?: { nombre: string; idioma: string; variables?: string[] };
  telefono?: string;
  cuentaId?: string | null;
};

export async function enviarMensaje(envio: Envio): Promise<boolean> {
  if (!config.zernio.apiKey) {
    log(`(simulado) WhatsApp → ${envio.telefono ?? envio.conversacionId}: ${envio.texto ?? `[plantilla ${envio.plantilla?.nombre}]`}`);
    return true;
  }

  const cuerpo: Record<string, unknown> = {};
  if (envio.plantilla) {
    // Plantilla: hace falta el número y la cuenta. Revisa el formato exacto en docs.zernio.com si Zernio lo rechaza.
    cuerpo.accountId = envio.cuentaId ?? config.zernio.cuentaWhatsapp;
    cuerpo.to = envio.telefono;
    cuerpo.template = {
      name: envio.plantilla.nombre,
      language: envio.plantilla.idioma,
      components: envio.plantilla.variables?.length
        ? [{ type: "body", parameters: envio.plantilla.variables.map((text) => ({ type: "text", text })) }]
        : [],
    };
  } else {
    cuerpo.conversationId = envio.conversacionId;
    cuerpo.message = envio.texto;
  }

  const res = await fetch(`${API}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.zernio.apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": randomUUID(),
    },
    body: JSON.stringify(cuerpo),
  });
  if (!res.ok) {
    log(`Zernio rechazó el envío (${res.status}):`, (await res.text()).slice(0, 500));
    return false;
  }
  return true;
}

// ── 4. Email al responsable (Gmail conectado en Zernio) ────────
export async function enviarEmail(asunto: string, texto: string): Promise<boolean> {
  const { apiKey, emailAccountId } = config.zernio;
  if (!apiKey || !emailAccountId || !config.emailResponsable) {
    log(`(simulado) Email al responsable · ${asunto}\n${texto}`);
    return true;
  }
  // Formato según docs.zernio.com (email). Si Zernio lo rechaza, revisa allí el campo "to".
  const res = await fetch(`${API}/email/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": randomUUID(),
    },
    body: JSON.stringify({
      accountId: emailAccountId,
      to: [{ email: config.emailResponsable }],
      subject: asunto,
      text: texto,
    }),
  });
  if (!res.ok) {
    log(`Zernio no pudo enviar el email (${res.status}):`, (await res.text()).slice(0, 500));
    return false;
  }
  return true;
}

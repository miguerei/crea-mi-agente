"use client";
import { useEffect, useRef, useState } from "react";

type Mensaje = { yo: boolean; texto: string };

export function Chat() {
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [texto, setTexto] = useState("");
  const [esperando, setEsperando] = useState(false);
  const [error, setError] = useState("");
  const lista = useRef<HTMLOListElement>(null);
  useEffect(() => { lista.current?.scrollTo({ top: lista.current.scrollHeight }); }, [mensajes, esperando]);

  async function enviar() {
    const t = texto.trim();
    if (!t || esperando) return;
    setMensajes((m) => [...m, { yo: true, texto: t }]);
    setTexto("");
    setError("");
    setEsperando(true);
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ texto: t }) });
      const d = await r.json();
      if (r.ok) setMensajes((m) => [...m, { yo: false, texto: d.respuesta }]);
      else setError(d.error);
    } catch {
      setError("No ha llegado la respuesta. Inténtalo otra vez.");
    }
    setEsperando(false);
  }

  return (
    <main className="chat">
      <header><strong>Habla con tu agente</strong><a href="/uso">Ver el gasto</a></header>
      <ol ref={lista} aria-live="polite">
        {mensajes.length === 0 && <li>Escríbeme como lo haría un cliente.</li>}
        {mensajes.map((m, i) => <li key={i} className={m.yo ? "yo" : ""}>{m.texto}</li>)}
        {esperando && <li>Escribiendo…</li>}
      </ol>
      <p role="alert">{error}</p>
      <form onSubmit={(ev) => { ev.preventDefault(); enviar(); }}>
        <textarea
          aria-label="Tu mensaje" rows={2} maxLength={2000} value={texto} placeholder="Escribe un mensaje"
          onChange={(ev) => setTexto(ev.target.value)}
          onKeyDown={(ev) => { if (ev.key === "Enter" && !ev.shiftKey && !ev.nativeEvent.isComposing) { ev.preventDefault(); enviar(); } }}
        />
        <button disabled={esperando}>Enviar</button>
      </form>
    </main>
  );
}

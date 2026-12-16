"use client";
import { useState } from "react";

/** La puerta: pide la contraseña y recarga la página. */
export function Entrar({ configurada }: { configurada: boolean }) {
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  if (!configurada) return <main className="puerta"><h1>Falta tu contraseña</h1><p>Crea CHAT_CLAVE en la guía y vuelve a desplegar.</p></main>;
  return (
    <main className="puerta">
      <h1>Tu agente está al otro lado</h1>
      <form
        onSubmit={async (ev) => {
          ev.preventDefault();
          const clave = new FormData(ev.currentTarget).get("clave");
          setCargando(true);
          const r = await fetch("/api/acceso", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clave }) }).catch(() => null);
          if (r?.ok) return location.reload();
          setError(r ? (await r.json()).error : "No hay conexión. Inténtalo otra vez.");
          setCargando(false);
        }}
      >
        <label htmlFor="clave">Contraseña</label>
        <input id="clave" name="clave" type="password" autoComplete="current-password" required autoFocus />
        <button disabled={cargando}>{cargando ? "Entrando…" : "Entrar"}</button>
        <p role="alert">{error}</p>
      </form>
    </main>
  );
}

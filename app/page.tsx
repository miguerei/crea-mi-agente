import { estadoConfiguracion } from "@/config";

export const dynamic = "force-dynamic";

/** Página de estado: el diagrama y qué piezas tienes ya conectadas (solo sí/no, nunca tus claves). */
export default function Inicio() {
  const estado = Object.entries(estadoConfiguracion());
  const listas = estado.filter(([, ok]) => ok).length;
  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 20px" }}>
      <h1 style={{ fontSize: 34, margin: "0 0 6px" }}>Crea mi agente</h1>
      <p style={{ margin: "0 0 24px", color: "#495057", fontSize: 18 }}>
        Tu agente está en marcha. Tienes {listas} de {estado.length} piezas conectadas.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 10, marginBottom: 28 }}>
        {estado.map(([pieza, ok]) => (
          <div key={pieza} style={{ background: ok ? "#d3f9d8" : "#fff3bf", border: "2px solid #1e1e1e", borderRadius: 12, padding: "10px 14px", fontSize: 16 }}>
            {ok ? "✔" : "○"} {pieza}
            <div style={{ fontSize: 13, color: "#495057" }}>{ok ? "conectado" : "modo simulado"}</div>
          </div>
        ))}
      </div>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/arquitectura.svg" alt="Diagrama de cómo funciona el agente" style={{ width: "100%", border: "2px solid #1e1e1e", borderRadius: 16, background: "#fff" }} />

      <p style={{ color: "#868e96", fontSize: 13, marginTop: 20 }}>
        <a href="/chat">Chat privado</a> · <a href="/uso">Gasto</a> · Webhook para Zernio: <code>/api/webhooks/zernio</code> · Cron: <code>/api/cron</code>
      </p>
    </main>
  );
}

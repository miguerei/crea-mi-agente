import { hayClave, quienEntra } from "@/acceso";
import { config } from "@/config";
import { resumenUsos } from "@/db";
import { dolares } from "@/precios";
import { Entrar } from "../entrar";
import "../estilos.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Gasto de tu agente", robots: { index: false } };

export default async function PaginaUso() {
  if (!(await quienEntra())) return <Entrar configurada={hayClave()} />;
  const r = await resumenUsos();
  const mayor = Math.max(...r.dias.map((d) => d.coste), 0.000001);
  return (
    <main className="uso">
      <a href="/chat">Volver al chat</a>
      <h1>Lo que gasta tu agente</h1>
      <p>Estimación de la API de Claude. La cifra oficial está en tu consola de Claude. Vercel, Neon, Zernio y Meta van aparte.</p>
      <dl>
        <div><dt>Hoy</dt><dd>{dolares(r.hoy.coste)}</dd></div>
        <div><dt>Este mes</dt><dd>{dolares(r.mes.coste)}</dd></div>
        <div><dt>Media por persona</dt><dd>{dolares(r.mediaPorPersona)}</dd></div>
        <div><dt>Tokens este mes</dt><dd>{r.mes.tokens.toLocaleString("es-ES")}</dd></div>
      </dl>
      {r.sinPrecio > 0 && <p>Hay {r.sinPrecio} llamadas con un modelo sin precio conocido: no están en la suma. Añádelo en src/precios.ts.</p>}
      {r.dias.length === 0 ? <p>Todavía no hay conversaciones este mes.</p> : (
        <table>
          <thead><tr><th>Día</th><th className="barra">Gasto</th><th>Dólares</th><th>Tokens</th></tr></thead>
          <tbody>
            {[...r.dias].reverse().map((d) => (
              <tr key={d.dia}>
                <td>{d.dia.slice(8)}/{d.dia.slice(5, 7)}</td>
                <td className="barra"><div style={{ width: `${(d.coste / mayor) * 100}%` }} /></td>
                <td>{dolares(d.coste)}</td>
                <td>{d.tokens.toLocaleString("es-ES")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p>Límite: {config.limiteMensajesDia} mensajes al día.</p>
    </main>
  );
}

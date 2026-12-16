// Genera el diagrama de arquitectura en dos formatos:
//   docs/arquitectura.excalidraw  → ábrelo y edítalo en https://excalidraw.com (Abrir → elige el archivo)
//   docs/arquitectura.svg         → imagen para el README y para la web (se copia a public/)
// Uso: npm run diagrama   (cambia las cajas de abajo y vuelve a ejecutarlo)
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";

const C = {
  azul: "#a5d8ff", verde: "#b2f2bb", naranja: "#ffd8a8", morado: "#d0bfff",
  turquesa: "#c3fae8", amarillo: "#fff3bf", gris: "#e9ecef", zona: "#dbe4ff", tinta: "#1e1e1e",
};

// ── Cajas ─────────────────────────────────────────────────────
const cajas = [
  { id: "cliente", x: 40, y: 110, w: 280, h: 100, color: C.azul, t: "Cliente", s: "WhatsApp en su móvil" },
  { id: "meta", x: 420, y: 110, w: 280, h: 100, color: C.verde, t: "Meta", s: "WhatsApp Business" },
  { id: "zernio", x: 800, y: 110, w: 300, h: 100, color: C.morado, t: "Zernio", s: "inbox y envío" },

  { id: "webhook", x: 790, y: 350, w: 320, h: 100, color: C.naranja, t: "Webhook", s: "/api/webhooks/zernio" },
  { id: "cerebro", x: 420, y: 480, w: 360, h: 120, color: C.turquesa, t: "runAgent · el cerebro", s: "src/agent/agent.ts" },
  { id: "instrucciones", x: 60, y: 485, w: 300, h: 110, color: C.amarillo, t: "Instrucciones", s: "agentes/*.md" },
  { id: "herramientas", x: 420, y: 700, w: 360, h: 120, color: C.naranja, t: "Herramientas", s: "agenda · guarda · avisa" },
  { id: "cron", x: 60, y: 860, w: 300, h: 110, color: C.morado, t: "Cron", s: "avisos y seguimiento" },

  { id: "claude", x: 1220, y: 480, w: 340, h: 90, color: C.amarillo, t: "Claude API", s: "Sonnet 5.5" },
  { id: "neon", x: 1220, y: 600, w: 340, h: 90, color: C.verde, t: "Neon", s: "memoria: leads y mensajes" },
  { id: "calendar", x: 1220, y: 720, w: 340, h: 90, color: C.azul, t: "Google Calendar", s: "reservas del negocio" },
  { id: "sheets", x: 1220, y: 840, w: 340, h: 90, color: C.verde, t: "Google Sheets", s: "CRM (opcional)" },
  { id: "email", x: 1220, y: 960, w: 340, h: 90, color: C.naranja, t: "Email al responsable", s: "Gmail vía Zernio" },
];
const zona = { x: 30, y: 290, w: 1130, h: 790, t: "VERCEL · TU CÓDIGO" };

// ── Flechas ───────────────────────────────────────────────────
const flechas = [
  { de: "cliente", a: "meta", p: [[320, 160], [420, 160]], doble: true },
  { de: "meta", a: "zernio", p: [[700, 160], [800, 160]], doble: true },
  { de: "zernio", a: "webhook", p: [[950, 210], [950, 350]], t: "1 · webhook firmado", tx: 960, ty: 265 },
  { de: "webhook", a: "cerebro", p: [[950, 450], [780, 530]], t: "2", tx: 880, ty: 500 },
  { de: "instrucciones", a: "cerebro", p: [[360, 540], [420, 540]] },
  { de: "cerebro", a: "claude", p: [[780, 525], [1220, 525]], doble: true, t: "3 · piensa", tx: 960, ty: 495 },
  { de: "cerebro", a: "neon", p: [[780, 575], [1220, 645]], doble: true, t: "recuerda", tx: 990, ty: 640 },
  { de: "cerebro", a: "herramientas", p: [[600, 600], [600, 700]], t: "4 · actúa", tx: 615, ty: 640 },
  { de: "herramientas", a: "calendar", p: [[780, 740], [1220, 765]] },
  { de: "herramientas", a: "sheets", p: [[780, 770], [1220, 885]] },
  { de: "herramientas", a: "email", p: [[780, 800], [1220, 1005]] },
  { de: "cron", a: "herramientas", p: [[360, 900], [420, 790]] },
  { de: "cerebro", a: "zernio", p: [[560, 480], [800, 195]], t: "5 · responde", tx: 560, ty: 320 },
];

const titulo = { x: 40, y: 30, t: "Crea mi agente · cómo funciona", size: 36 };
const pie = {
  x: 40, y: 1110, size: 18,
  t: "1 El cliente escribe   2 Zernio avisa a tu código   3 Claude decide   4 Las herramientas actúan   5 Zernio responde por WhatsApp",
};

// ── Excalidraw ────────────────────────────────────────────────
let semilla = 1;
const base = () => ({
  angle: 0, strokeColor: C.tinta, backgroundColor: "transparent", fillStyle: "solid", strokeWidth: 2,
  strokeStyle: "solid", roughness: 1, opacity: 100, groupIds: [], frameId: null, roundness: null,
  seed: semilla++, version: 1, versionNonce: semilla++, isDeleted: false, boundElements: [],
  updated: 1, link: null, locked: false,
});
const texto = (id, x, y, w, h, t, size, extra = {}) => ({
  ...base(), id, type: "text", x, y, width: w, height: h, text: t, originalText: t, fontSize: size,
  fontFamily: 5, textAlign: "center", verticalAlign: "middle", containerId: null, lineHeight: 1.25,
  autoResize: true, ...extra,
});

const el = [];
el.push({ ...base(), id: "zona", type: "rectangle", x: zona.x, y: zona.y, width: zona.w, height: zona.h,
  backgroundColor: C.zona, strokeStyle: "dashed", roundness: { type: 3 }, opacity: 60 });
el.push(texto("zona-t", zona.x + 24, zona.y + 18, 360, 30, zona.t, 24, { textAlign: "left", verticalAlign: "top" }));
el.push(texto("titulo", titulo.x, titulo.y, 700, 45, titulo.t, titulo.size, { textAlign: "left", verticalAlign: "top" }));
el.push(texto("pie", pie.x, pie.y, 1500, 25, pie.t, pie.size, { textAlign: "left", verticalAlign: "top", strokeColor: "#495057" }));

for (const c of cajas) {
  const contenido = `${c.t}\n${c.s}`;
  el.push({ ...base(), id: c.id, type: "rectangle", x: c.x, y: c.y, width: c.w, height: c.h,
    backgroundColor: c.color, roundness: { type: 3 }, boundElements: [{ type: "text", id: `${c.id}-t` }] });
  el.push(texto(`${c.id}-t`, c.x + 10, c.y + c.h / 2 - 25, c.w - 20, 50, contenido, 20, { containerId: c.id }));
}
const porId = Object.fromEntries(el.map((e) => [e.id, e]));
flechas.forEach((f, i) => {
  const id = `flecha-${i}`;
  const [[x1, y1], [x2, y2]] = f.p;
  const flecha = { ...base(), id, type: "arrow", x: x1, y: y1, width: Math.abs(x2 - x1), height: Math.abs(y2 - y1),
    points: [[0, 0], [x2 - x1, y2 - y1]], lastCommittedPoint: null, roundness: { type: 2 },
    startBinding: { elementId: f.de, focus: 0, gap: 4 }, endBinding: { elementId: f.a, focus: 0, gap: 4 },
    startArrowhead: f.doble ? "arrow" : null, endArrowhead: "arrow", elbowed: false };
  el.push(flecha);
  porId[f.de].boundElements.push({ type: "arrow", id });
  porId[f.a].boundElements.push({ type: "arrow", id });
  if (f.t) el.push(texto(`${id}-t`, f.tx, f.ty, f.t.length * 10, 25, f.t, 18, { textAlign: "left", verticalAlign: "top", strokeColor: "#364fc7" }));
});

mkdirSync("docs", { recursive: true });
writeFileSync("docs/arquitectura.excalidraw", JSON.stringify({
  type: "excalidraw", version: 2, source: "https://excalidraw.com",
  elements: el, appState: { viewBackgroundColor: "#ffffff", gridSize: null }, files: {},
}, null, 2));

// ── SVG ───────────────────────────────────────────────────────
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const fuente = `font-family="Inter, 'Segoe UI', Helvetica, Arial, sans-serif"`;
let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1160" width="1600" height="1160" ${fuente}>
<defs><marker id="p" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
<path d="M0,0 L10,5 L0,10 z" fill="${C.tinta}"/></marker></defs>
<rect width="1600" height="1160" fill="#ffffff"/>
<text x="${titulo.x}" y="${titulo.y + 36}" font-size="${titulo.size}" font-weight="700" fill="${C.tinta}">${esc(titulo.t)}</text>
<rect x="${zona.x}" y="${zona.y}" width="${zona.w}" height="${zona.h}" rx="24" fill="${C.zona}" fill-opacity="0.6" stroke="#4c6ef5" stroke-width="2" stroke-dasharray="10 8"/>
<text x="${zona.x + 24}" y="${zona.y + 42}" font-size="22" font-weight="700" fill="#364fc7" letter-spacing="1">${esc(zona.t)}</text>
`;
for (const f of flechas) {
  const [[x1, y1], [x2, y2]] = f.p;
  svg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.tinta}" stroke-width="2.5" marker-end="url(#p)"${f.doble ? ` marker-start="url(#p)"` : ""}/>\n`;
  if (f.t) svg += `<text x="${f.tx}" y="${f.ty + 18}" font-size="18" font-weight="600" fill="#364fc7">${esc(f.t)}</text>\n`;
}
for (const c of cajas) {
  const cx = c.x + c.w / 2, cy = c.y + c.h / 2;
  svg += `<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="16" fill="${c.color}" stroke="${C.tinta}" stroke-width="2"/>
<text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="22" font-weight="700" fill="${C.tinta}">${esc(c.t)}</text>
<text x="${cx}" y="${cy + 24}" text-anchor="middle" font-size="17" fill="#343a40">${esc(c.s)}</text>\n`;
}
svg += `<text x="${pie.x}" y="${pie.y + 20}" font-size="${pie.size}" fill="#495057">${esc(pie.t)}</text>\n</svg>\n`;
writeFileSync("docs/arquitectura.svg", svg);
mkdirSync("public", { recursive: true });
copyFileSync("docs/arquitectura.svg", "public/arquitectura.svg");

// Formato para el visor de Excalidraw de Claude (con "label" en las cajas)
if (process.argv.includes("--mcp")) {
  const mcp = [{ type: "cameraUpdate", width: 1600, height: 1200, x: 0, y: 0 }];
  mcp.push({ type: "rectangle", id: "zona", x: zona.x, y: zona.y, width: zona.w, height: zona.h, backgroundColor: C.zona, fillStyle: "solid", strokeStyle: "dashed", roundness: { type: 3 } });
  mcp.push({ type: "text", id: "zona-t", x: zona.x + 24, y: zona.y + 18, text: zona.t, fontSize: 24 });
  mcp.push({ type: "text", id: "titulo", x: titulo.x, y: titulo.y, text: titulo.t, fontSize: 36 });
  for (const c of cajas) mcp.push({ type: "rectangle", id: c.id, x: c.x, y: c.y, width: c.w, height: c.h, backgroundColor: c.color, fillStyle: "solid", roundness: { type: 3 }, label: { text: `${c.t}\n${c.s}`, fontSize: 20 } });
  flechas.forEach((f, i) => {
    const [[x1, y1], [x2, y2]] = f.p;
    mcp.push({ type: "arrow", id: `f${i}`, x: x1, y: y1, width: x2 - x1, height: y2 - y1, points: [[0, 0], [x2 - x1, y2 - y1]], startArrowhead: f.doble ? "arrow" : null, endArrowhead: "arrow", startBinding: { elementId: f.de }, endBinding: { elementId: f.a } });
    if (f.t) mcp.push({ type: "text", id: `f${i}-t`, x: f.tx, y: f.ty, text: f.t, fontSize: 18, strokeColor: "#364fc7" });
  });
  mcp.push({ type: "text", id: "pie", x: pie.x, y: pie.y, text: pie.t, fontSize: 18 });
  writeFileSync(process.argv[process.argv.indexOf("--mcp") + 1], JSON.stringify(mcp));
}
console.log("Diagrama generado: docs/arquitectura.excalidraw y docs/arquitectura.svg");

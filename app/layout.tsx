import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Crea mi agente",
  description: "Tu agente de WhatsApp con Claude, desplegado en Vercel.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body style={{ margin: 0, fontFamily: "Inter, 'Segoe UI', Helvetica, Arial, sans-serif", background: "#f8f9fa", color: "#1e1e1e" }}>
        {children}
      </body>
    </html>
  );
}

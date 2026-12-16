import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Las instrucciones del agente (agentes/*.md) se leen en tiempo de ejecución,
  // así que hay que incluirlas en el paquete que Vercel despliega.
  outputFileTracingIncludes: {
    "/api/webhooks/zernio": ["./agentes/**/*"],
    "/api/cron": ["./agentes/**/*"],
    "/api/chat": ["./agentes/**/*"],
  },
};

export default nextConfig;

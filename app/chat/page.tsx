import { hayClave, quienEntra } from "@/acceso";
import { Entrar } from "../entrar";
import { Chat } from "./chat";
import "../estilos.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Habla con tu agente", robots: { index: false } };

export default async function PaginaChat() {
  return (await quienEntra()) ? <Chat /> : <Entrar configurada={hayClave()} />;
}

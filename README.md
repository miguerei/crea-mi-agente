# Crea mi agente

**Crea tu propio agente de IA y déjalo respondiendo en la nube.** Tu IA de código te hace las preguntas, lo construye contigo y te enseña en qué escalón estás. No hace falta saber programar ni tener cuenta de GitHub.

## Empieza aquí

Abre Claude Code o Codex en tu ordenador y pega esto:

```text
Quiero crear mi agente con esta plantilla: https://github.com/miguerei/crea-mi-agente
Descárgala en una carpeta nueva, lee AGENTS.md y guíame paso a paso.
```

A partir de ahí, contesta a sus preguntas. Puedes parar cuando quieras: al volver, abre la misma carpeta y escribe «seguimos».

## Los 8 escalones

| | Escalón | Qué pasa |
|---|---|---|
| 1 | El problema | Elegís un solo trabajo que te quite tiempo |
| 2 | Tu agente | Decides su nombre, su tono y sus límites |
| 3 | El cerebro | Conectas la API de Claude |
| 4 | El ensayo | Hablas con él antes que nadie |
| 5 | La memoria | Recuerda a cada persona |
| 6 | La nube | Se publica en Vercel y ya responde |
| 7 | Las conexiones | WhatsApp, avisos y calendario, si los necesitas |
| 8 | En marcha | Controlas el gasto y, si es para un cliente, lo entregas |

Mientras avanzas, una página en tu ordenador muestra la escalera y enciende cada pieza de tu agente.

## ⚠️ No publiques tu agente en GitHub

De GitHub solo se **descarga** esta plantilla. Tu agente, con tus instrucciones y los datos de tu negocio, se queda en tu ordenador y en tu cuenta de Vercel. **Nada de lo que hagas vuelve a GitHub, ni en público ni en privado.**

**No hagas esto:**
- Crear un repositorio con tu agente, pulsar *Fork* o usar *Use this template*.
- Pedirle a tu IA «súbelo a GitHub» o «haz push».
- Arrastrar la carpeta a la web de GitHub o publicarla con GitHub Desktop.
- Conectar Vercel con GitHub. No hace falta: `npm run desplegar` publica desde tu carpeta.
- Pegar claves, capturas con claves o el archivo `.env.local` en *issues*, foros o chats.

**La plantilla te ayuda a cumplirlo:**
- Al empezar, desconecta la carpeta de GitHub y bloquea `git push`.
- Impide guardar en git el archivo de claves y las claves más comunes.
- `AGENTS.md` ordena a Claude Code y a Codex que no publiquen nada, aunque se lo pidas.

Estas protecciones evitan descuidos, pero no pueden impedir una subida manual desde la web.

**¿Se te ha escapado una clave?** Anúlala primero en el servicio donde la creaste. Después crea otra, pégala en la página de la guía y ejecuta `npm run desplegar`. Borrar el archivo o el repositorio no basta: la clave puede estar ya copiada.

## Tus claves están a salvo
- Las pegas en una página que solo existe en tu ordenador. No pasan por el chat.
- Se guardan en `.env.local`, un archivo que git ignora.
- Se publica directamente en tu cuenta de Vercel, que guarda las claves cifradas.
- El chat web y la página de gasto piden contraseña.
- Hay un límite de mensajes al día para que no haya sorpresas en la factura.

![Cómo funciona](docs/arquitectura.svg)

## Cómo funciona, en 5 pasos
1. **El cliente escribe** a tu número de WhatsApp Business (Meta).
2. **Zernio avisa a tu código** con un webhook firmado (`/api/webhooks/zernio`).
3. **Claude decide** qué contestar con tus instrucciones (`agentes/*.md`) y lo que recuerda de esa persona (Neon).
4. **Las herramientas actúan:** miran tu calendario, reservan la cita, guardan el lead y te avisan.
5. **Zernio responde** por WhatsApp. Cada día, el cron envía recordatorios y hace seguimiento a quien dejó de contestar.

## Qué necesitas
| Pieza | Para qué | Coste |
|---|---|---|
| [Claude Code](https://claude.com/claude-code) o Codex | Te guía y construye | Según tu plan |
| [Node.js](https://nodejs.org) 20.12 o posterior | Ejecutar la plantilla | Gratis |
| [API de Claude](https://platform.claude.com) | El cerebro | Pago por uso, aparte de tu suscripción |
| [Neon](https://neon.tech) | La memoria | Gratis para empezar |
| [Vercel](https://vercel.com) | La nube | Gratis solo para uso personal. Un negocio necesita el plan de pago |
| [Zernio](https://zernio.com) y WhatsApp Business | WhatsApp y avisos (opcional) | De pago. Consulta sus tarifas y las de Meta |
| Google Calendar y Sheets | Citas y contactos (opcional) | Gratis |

## Cuánto gasta
Hay dos gastos distintos:
- **Construirlo:** lo que consume tu IA de código. En Claude Code, si abres la sesión dentro de la carpeta, verás un medidor encima del mensaje.
- **Usarlo:** cada respuesta de tu agente se paga en la API. Lo ves en `/uso` y con `npm run gasto`.

Las cifras son estimaciones. La factura es la de tu consola de Claude.

## Si algo no va
- **La escalera no abre:** ejecuta `npm run guia` en la terminal, dentro de la carpeta.
- **El medidor no aparece:** actualiza Claude Code, ábrelo en esta carpeta y acepta confiar en ella. No existe en Codex.
- **El agente no contesta:** ejecuta `npm run comprobar` y mira *Logs* en Vercel.
- **Recordatorios cada hora:** el plan gratuito de Vercel solo permite una ejecución al día.

## Aviso
Plantilla educativa. Se ofrece sin garantías: revisa la seguridad antes de usarla con clientes reales, y comprueba las condiciones de WhatsApp, Zernio, Vercel y Claude y la normativa de protección de datos.

## Licencia
MIT. Ver [LICENSE](LICENSE).

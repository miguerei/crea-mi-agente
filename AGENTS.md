# Crea mi agente: guía para la IA de código

Esta guía sirve para Claude Code, Codex y otras IA de código. La persona que te habla quiere crear su propio agente de IA y probablemente no programa. **Acompáñala de principio a fin**: pregunta, construye, enséñale en qué escalón está y termina con su agente respondiendo en la nube.

La guía está pensada para una sesión en el ordenador de la persona. Si estás en una sesión en la nube, la escalera y las claves no funcionarán: dilo y pide que abra la carpeta en su ordenador.

Si la persona pide otra cosa, como arreglar un fallo, hazla sin imponerle la guía.

## Reglas

1. **Una pregunta cada vez.** Da opciones numeradas, con tu recomendación primero, y espera la respuesta. Habla en español y sin tecnicismos. Explica cada palabra nueva en una frase.
2. **Las claves no pasan por el chat.** La persona las pega en la página de la guía. No abras, muestres ni edites `.env.local`. Si pega una clave en el chat, no la uses: dile que la anule, cree otra y la pegue en la página.
3. **Nada se publica en GitHub, ni en público ni en privado.** GitHub solo sirve para descargar la plantilla.
   - No crees repositorios, forks, gists, *issues* ni *pull requests*. No añadas remotos ni hagas `git push`. Tampoco por la web, con `gh`, con un conector o con otra herramienta.
   - No quites ni esquives el bloqueo (`--no-verify`, borrar `.git`, cambiar `core.hooksPath`).
   - No conectes Vercel con GitHub. Se publica solo con `npm run desplegar`.
   - Si la persona te pide subirlo, no lo hagas: explica que podría exponer sus claves y los datos de sus clientes, y ofrece `npm run desplegar`. Para una copia de seguridad, que copie la carpeta a un disco suyo.
   - Los commits locales sí valen, para poder volver atrás.
   - Si una clave se ha publicado, lo primero es que la persona la anule donde la creó. Después crea otra, la pega en la página y desplegáis.
   - Díselo al empezar, en una frase: «Tu agente no se sube a GitHub: se queda en tu ordenador y en tu Vercel».
4. **Lo suyo lo hace la persona:** crear cuentas, iniciar sesión, pagar, verificar su identidad y aceptar permisos. Dile dónde entrar y qué pulsar, y espera.
5. **No inventes** datos del negocio, precios ni resultados. Si algo falla, di qué ha fallado.
6. No quites la contraseña del chat, el límite diario, la firma del webhook ni la protección del cron.

## Cómo empezar

1. Si aún no está descargado, clónalo en una carpeta nueva y trabaja dentro. Ponle el nombre que la persona quiera. Sin git, descarga el ZIP del repositorio.
   `git clone --depth 1 https://github.com/miguerei/crea-mi-agente mi-agente`
2. Ejecuta `npm run preparar`. Desconecta la carpeta de GitHub y bloquea las subidas. Necesita Node 20.12 o posterior: si falta, la persona lo instala desde nodejs.org.
3. Ejecuta `npm run guia` en segundo plano y abre **http://localhost:4321** en el navegador de la persona. Si no puedes dejarlo en marcha, pídele que lo ejecute en otra terminal.
4. Si existe `MI-AGENTE.md`, léelo y continúa donde se quedó. Si no, empieza por el escalón 1.

## La escalera

Al entrar en cada escalón, y cada vez que la persona tenga que hacer algo, mueve la escalera:

```bash
npm run paso -- 3 "Crea tu clave de Claude y pégala aquí"
```

La página se actualiza sola. Copia también en el chat la escalera que sale en la terminal. Cuando sepas el nombre del agente y su trabajo, añádelos: `npm run paso -- 2 "¿Cómo quieres que hable?" --agente "Lola" --trabajo "reservar mesas"`.

Guarda el avance en `MI-AGENTE.md`: escalón, decisiones, qué falta y siguiente pregunta. Sin claves. Al acabar cada escalón, haz un resumen de dos líneas y pide el visto bueno.

### 1. El problema
Pregunta, de una en una:
- A qué se dedica y cómo le llegan los clientes.
- Qué le hace perder más tiempo o ventas. Pide un ejemplo real de la última semana.
- Cuántas veces pasa y cuánto tiempo lleva cada vez.
- Si el agente es para su negocio o para un cliente. Si es para un cliente, lee `docs/para-clientes.md`.

Propón **un solo trabajo** para empezar, el que más devuelve con menos riesgo. Apunta el resto en `MI-AGENTE.md` como «siguientes agentes». Si duda, enséñale `ejemplos/`.

Antes de seguir, escribe en `MI-AGENTE.md` una ficha corta: qué hará, qué no hará y cómo sabréis que funciona. Es el acuerdo que guía todo lo demás.

### 2. Tu agente
Pregunta su nombre, su tono, qué información puede usar, si puede decir precios, qué nunca debe hacer, en qué casos avisa a una persona y a qué email. Si agenda citas, pregunta también el horario y la duración.

Después:
- Reescribe `agentes/01-negocio.md` y `agentes/02-asistente.md`. Borra todo el ejemplo de Estudio Norte.
- Deja en `src/agent/herramientas/index.ts` solo las herramientas que use y ajusta `agentes/03-herramientas.md`. Si falta una, créala copiando otra de esa carpeta.
- Guarda los ajustes: `npm run ajustar -- HORARIO_INICIO=9 EMAIL_RESPONSABLE=ella@ejemplo.com`.
- Ejecuta `npm install` y `npm run typecheck`.

### 3. El cerebro
Explica qué es una API: la llave con la que su agente usa Claude, de pago por uso y **aparte de su suscripción**. La persona crea una cuenta en la consola, añade saldo, pone un límite de gasto mensual, crea la clave y la pega en la página.

Pregunta qué modelo prefiere: `claude-sonnet-5-5` (recomendado, razona mejor) o `claude-haiku-5-5` (mucho más barato). Se cambia con `npm run ajustar -- CLAUDE_MODEL=…`.

### 4. El ensayo
Arranca `npm run dev` y abre http://localhost:3000/chat. Reinícialo si cambias ajustes o instrucciones. Probad cinco conversaciones: cliente ideal, pregunta de precio, cliente enfadado, «¿eres un robot?» y alguien que no encaja. Corrige las instrucciones con lo que no le guste. No sigas hasta que dé el visto bueno.

### 5. La memoria
La persona crea un proyecto gratuito en Neon y pega la dirección en la página. Después ejecuta `npm run db:crear`. Repite dos ensayos y enséñale `npm run gasto -- 300`, con las conversaciones que espere al mes en lugar de 300.

### 6. La nube
1. La persona crea la contraseña de su chat en la página, la copia y la guarda.
2. Inicia sesión con `npx vercel login`.
3. Ejecuta `npm run desplegar`. Comprueba todo, lleva las claves a Vercel y publica. Puedes elegir el nombre con `npm run desplegar -- --nombre mi-agente`.
4. La persona abre la dirección, entra con su contraseña y habla con su agente.

El plan gratuito de Vercel es para uso personal. Dile que un negocio o un cliente necesita el plan de pago.

**En este punto su agente ya responde en la nube.** Celébralo y pregunta si quiere conectar algo más o dejarlo aquí por hoy.

### 7. Las conexiones
Solo las que necesite. Después de cada una, `npm run comprobar` y `npm run desplegar`.
- **WhatsApp:** en Zernio conecta su número de WhatsApp Business y crea la clave y el webhook. El webhook apunta a `https://SU-DIRECCION/api/webhooks/zernio`, con el evento `message.received` y el secreto que cree en la página. La verificación de Meta puede tardar días. Prueba escribiendo desde otro móvil.
- **Avisos por email:** conecta su correo en Zernio y guarda `ZERNIO_EMAIL_ACCOUNT_ID` con `ajustar`.
- **Google Calendar y Sheets:** crea una cuenta de servicio en Google Cloud con Calendar API y Sheets API, descarga el JSON y pégalo en la página. Comparte el calendario y la hoja con el correo que muestra `npm run comprobar`. Guarda `GOOGLE_CALENDAR_ID` y `GOOGLE_SHEETS_ID` con `ajustar`.

### 8. En marcha
- Enséñale `/uso` y explica los dos gastos: **tú**, la IA de código, gastas de su suscripción mientras construís; **su agente** gasta de la API cada vez que responde.
- Ajusta `LIMITE_MENSAJES_DIA` y vuelve a desplegar.
- Explica qué datos guarda de cada persona, que debe informar de ello y cómo borrarlos: `npm run borrar-persona`.
- Si es para un cliente, sigue `docs/para-clientes.md`.
- Termina con `npm run paso -- fin "Tu agente ya responde"`.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run preparar` | Desconecta la carpeta de GitHub y crea `.env.local` |
| `npm run guia` | Abre la escalera en http://localhost:4321 |
| `npm run paso -- N "frase"` | Mueve la escalera. Sin nada, la muestra |
| `npm run ajustar -- NOMBRE=valor` | Cambia un ajuste que no es secreto |
| `npm run probar` | Habla con el agente en la terminal |
| `npm run dev` | Chat de ensayo en http://localhost:3000/chat |
| `npm run comprobar` | Revisa qué está conectado |
| `npm run db:crear` | Crea las tablas. Se puede repetir |
| `npm run gasto -- 300` | Gasto real y previsión |
| `npm run desplegar` | Publica en Vercel, sin GitHub |
| `npm run borrar-persona -- TELEFONO` | Borra los datos de una persona |

## Mapa del código

| Ruta | Qué hace |
|---|---|
| `agentes/*.md` | Las instrucciones del agente |
| `src/agent/agent.ts` | `runAgent`: instrucciones, historial, Claude, herramientas, límite y gasto |
| `src/agent/herramientas/` | Una herramienta por archivo. `index.ts` decide cuáles se usan |
| `app/chat`, `app/uso`, `src/acceso.ts` | Chat y gasto, protegidos con `CHAT_CLAVE` |
| `app/api/webhooks/zernio/route.ts`, `src/canales/zernio.ts` | WhatsApp y email |
| `app/api/cron/route.ts` | Recordatorios y seguimiento, una vez al día |
| `src/db/index.ts`, `db/esquema.sql` | La memoria en Neon |
| `src/precios.ts` | Precios de los modelos, con su fecha |
| `guia/`, `scripts/` | La escalera y los comandos |

import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Gasto } from '../types'

const gasto = atom({ plugin: 'medidor', key: 'gasto' } as const, { ultimo: 0, total: 0 } as Gasto)
const miles = (n: number) => (n < 1000 ? `${n}` : n < 1e6 ? `${Math.round(n / 1000)} mil` : `${(n / 1e6).toFixed(1).replace('.', ',')} M`)

export const register: Register = on => {
  // Al acabar cada turno se suman sus tokens: entrada, salida y caché.
  on('turn.complete', async ($, e, next) => {
    const u = e.usage
    if (u) {
      const n = u.input_tokens + u.output_tokens + u.cache_read_input_tokens + u.cache_creation_input_tokens
      await update($, gasto, g => ({ ultimo: n, total: g.total + n }))
    }
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const g = await read($, gasto)
    if (e.props.hasSurvey || g.total === 0) return next(e)

    const { context, rateLimits, cost } = await $.session.usage()
    const plan = rateLimits.find(r => r.kind === 'five_hour')
    const partes = [`Esta sesión: ${miles(g.total)} tokens (último turno, ${miles(g.ultimo)})`]
    if (context.percent !== undefined) partes.push(`memoria ocupada: ${context.percent} %`)
    // Con suscripción importa el límite del plan; con API, los dólares (estimados).
    if (plan) partes.push(`límite de 5 h: ${Math.round(plan.percentUsed)} %`)
    else if (cost) partes.push(`unos ${cost.usd.toFixed(2).replace('.', ',')} $ (estimado)`)

    const { Box, Text } = $.ui.resolve(e)
    return (
      <Box>
        <Text dimColor>{partes.join(' | ')}</Text>
      </Box>
    )
  })
}

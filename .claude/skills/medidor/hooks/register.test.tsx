import { expect, test } from 'claude-code/testing'

const BANDA = { plugin: 'medidor', component: 'AbovePrompt', props: { hasSurvey: false } } as const
const uso = { model: 'claude-sonnet-5-5', input_tokens: 1000, output_tokens: 500, cache_read_input_tokens: 20000, cache_creation_input_tokens: 500 }

for (const conPlan of [true, false]) {
  test(`suma dos turnos, ${conPlan ? 'con suscripción' : 'con API'}`, async ($, on) => {
    on('turn.complete', () => ({ text: '' }))
    on('ui.render', ($, e) => {
      const { Text } = $.ui.resolve(e)
      return <Text>motor</Text>
    })
    on('session.usage', () => ({
      value: { startedAt: 0, context: { window: 200000, tokens: 22000, percent: 11 }, rateLimits: conPlan ? [{ kind: 'five_hour', percentUsed: 31.4 }] : [], cost: { usd: 0.424 } },
    }))
    const turno = { text: 'hola', reason: 'answer', usage: uso } as never
    await $.turn.complete(turno)
    await $.turn.complete(turno)
    for (const surface of ['terminal', 'desktop', 'vscode'] as const) {
      const ui = await $.ui.mount({ ...BANDA, surface } as never)
      const t = (await ui.find({ type: 'Text', text: /Esta sesión/ }))?.text
      expect(t).toBe(`Esta sesión: 44 mil tokens (último turno, 22 mil) | memoria ocupada: 11 % | ${conPlan ? 'límite de 5 h: 31 %' : 'unos 0,42 $ (estimado)'}`)
      await ui.unmount()
    }
  })
}

export type Gasto = { ultimo: number; total: number }

declare module 'claude-code' {
  interface PluginState {
    medidor: { gasto: Gasto }
  }
}

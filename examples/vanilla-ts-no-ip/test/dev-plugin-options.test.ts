import { describe, expect, it } from 'vitest'
import { DevPlugin } from '../../../src/plugins/dev'

// Vite's full bundle mode hands plugins to Rolldown, which redefines `filter`
// on hook objects with non-configurable accessors, so `delete` throws.
function lockFilter(hook: any) {
  let value = hook.filter
  Object.defineProperty(hook, 'filter', {
    get: () => value,
    set: (v) => { value = v },
    enumerable: true,
    configurable: false,
  })
}

describe('dev plugin options hook', () => {
  it('clears the hook filters when they are not configurable', () => {
    const plugin: any = DevPlugin({
      options: { disable: false, devOptions: { enabled: true } },
    } as any)
    lockFilter(plugin.resolveId)
    lockFilter(plugin.load)

    expect(() => plugin.options()).not.toThrow()
    expect(plugin.resolveId.filter).toBeUndefined()
    expect(plugin.load.filter).toBeUndefined()
  })
})

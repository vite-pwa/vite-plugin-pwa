import type { TrustedScriptURL } from 'trusted-types/lib'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const workboxInstances: Array<{
  scriptURL: string | TrustedScriptURL
  registerOptions: Record<string, unknown>
}> = []

const mockRegistration = {} as ServiceWorkerRegistration

vi.mock('workbox-window', () => {
  class MockWorkbox {
    scriptURL: string | TrustedScriptURL
    registerOptions: Record<string, unknown>

    constructor(scriptURL: string | TrustedScriptURL, registerOptions: Record<string, unknown> = {}) {
      this.scriptURL = scriptURL
      this.registerOptions = registerOptions
      workboxInstances.push({ scriptURL, registerOptions })
    }

    addEventListener() {}
    messageSkipWaiting() {}
    register() {
      return Promise.resolve(mockRegistration)
    }
  }

  return { Workbox: MockWorkbox }
})

vi.mock('react', () => ({
  useState: <T>(initial: T | (() => T)) => [
    typeof initial === 'function' ? (initial as () => T)() : initial,
    vi.fn(),
  ],
}))

vi.mock('preact/hooks', () => ({
  useState: <T>(initial: T | (() => T)) => [
    typeof initial === 'function' ? (initial as () => T)() : initial,
    vi.fn(),
  ],
}))

function createMockTrustedScriptURL(url: string): TrustedScriptURL {
  return {
    toString: () => url,
    toJSON: () => url,
  } as unknown as TrustedScriptURL
}

async function flushAsync() {
  await new Promise(resolve => setTimeout(resolve, 10))
}

describe('trusted types support for workbox', () => {
  const originalNavigator = globalThis.navigator

  beforeEach(() => {
    workboxInstances.length = 0
    vi.stubGlobal('navigator', { serviceWorker: {} })
  })

  afterEach(() => {
    vi.stubGlobal('navigator', originalNavigator)
    vi.clearAllMocks()
  })

  it('passes a static TrustedScriptURL directly to Workbox and its string value to onRegisteredSW', async () => {
    const { registerSW } = await import('../src/client/build/register')
    const trustedUrl = createMockTrustedScriptURL('/custom/sw.js')
    const onRegisteredSW = vi.fn()

    registerSW({
      trustedScriptUrl: trustedUrl,
      onRegisteredSW,
    })

    await flushAsync()

    expect(workboxInstances).toHaveLength(1)
    expect(workboxInstances[0].scriptURL).toBe(trustedUrl)
    expect(workboxInstances[0].registerOptions).toEqual({ scope: '__SCOPE__', type: '__TYPE__' })
    expect(onRegisteredSW).toHaveBeenCalledWith('/custom/sw.js', mockRegistration)
  })

  it('invokes a trustedScriptUrl callback with the resolved sw url and passes the TrustedScriptURL to Workbox', async () => {
    const { registerSW } = await import('../src/client/build/register')
    const trustedUrl = createMockTrustedScriptURL('/trusted/__SW__')
    const createTrustedUrl = vi.fn((swUrl: string) => {
      expect(swUrl).toBe('__SW__')
      return trustedUrl
    })
    const onRegisteredSW = vi.fn()

    registerSW({
      trustedScriptUrl: createTrustedUrl,
      onRegisteredSW,
    })

    await flushAsync()

    expect(createTrustedUrl).toHaveBeenCalledOnce()
    expect(createTrustedUrl).toHaveBeenCalledWith('__SW__')
    expect(workboxInstances).toHaveLength(1)
    expect(workboxInstances[0].scriptURL).toBe(trustedUrl)
    expect(onRegisteredSW).toHaveBeenCalledWith('/trusted/__SW__', mockRegistration)
  })

  it('preserves default string sw url when trustedScriptUrl is omitted', async () => {
    const { registerSW } = await import('../src/client/build/register')
    const onRegisteredSW = vi.fn()

    registerSW({ onRegisteredSW })

    await flushAsync()

    expect(workboxInstances).toHaveLength(1)
    expect(workboxInstances[0].scriptURL).toBe('__SW__')
    expect(onRegisteredSW).toHaveBeenCalledWith('__SW__', mockRegistration)
  })

  it('forwards errors thrown by trustedScriptUrl callback to onRegisterError', async () => {
    const { registerSW } = await import('../src/client/build/register')
    const error = new TypeError('Trusted Types policy rejected URL')
    const onRegisterError = vi.fn()

    registerSW({
      trustedScriptUrl: () => {
        throw error
      },
      onRegisterError,
    })

    await flushAsync()

    expect(workboxInstances).toHaveLength(0)
    expect(onRegisterError).toHaveBeenCalledOnce()
    expect(onRegisterError).toHaveBeenCalledWith(error)
  })

  it.each([
    ['vue', () => import('../src/client/build/vue')],
    ['react', () => import('../src/client/build/react')],
    ['preact', () => import('../src/client/build/preact')],
    ['solid', () => import('../src/client/build/solid')],
    ['svelte', () => import('../src/client/build/svelte')],
  ])('forwards trustedScriptUrl in %s useRegisterSW wrapper', async (_framework, loadModule) => {
    const { useRegisterSW } = await loadModule()
    const trustedUrl = createMockTrustedScriptURL('/wrapped/sw.js')

    useRegisterSW({
      trustedScriptUrl: trustedUrl,
    })

    await flushAsync()

    expect(workboxInstances).toHaveLength(1)
    expect(workboxInstances[0].scriptURL).toBe(trustedUrl)
  })
})

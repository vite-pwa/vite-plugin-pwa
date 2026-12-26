import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const skipWaitingAndClaim = /self\.skipWaiting\(\)[,;]?\s*(?:\w+\.)?clientsClaim\(\)/

describe('autoUpdate: skipWaiting and clientsClaim', () => {
  let root: string

  beforeEach(() => {
    root = realpathSync(mkdtempSync(join(tmpdir(), 'vite-plugin-pwa-')))
    writeFileSync(join(root, 'index.html'), '<html><head></head><body></body></html>')
  })

  afterEach(() => {
    rmSync(root, { recursive: true, force: true })
  })

  async function buildSW(options: Parameters<typeof VitePWA>[0]) {
    await build({
      root,
      configFile: false,
      logLevel: 'silent',
      plugins: [VitePWA(options)],
    })
    return readFileSync(join(root, 'dist/sw.js'), 'utf-8')
  }

  it.each([undefined, 'auto', 'script', 'script-defer', 'inline', null, false] as const)('are enabled with injectRegister: %s', async (injectRegister) => {
    expect(await buildSW({ registerType: 'autoUpdate', injectRegister })).toMatch(skipWaitingAndClaim)
  })

  it('are not enabled with registerType: prompt', async () => {
    expect(await buildSW({ registerType: 'prompt', injectRegister: 'script' })).not.toMatch(skipWaitingAndClaim)
  })
})

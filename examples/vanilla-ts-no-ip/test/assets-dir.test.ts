import type { ManifestTransform } from 'workbox-build'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

describe.each(['generateSW', 'injectManifest'] as const)('build.assetsDir: precache entries without revision (%s)', (strategies) => {
  let root: string

  beforeEach(() => {
    root = realpathSync(mkdtempSync(join(tmpdir(), 'vite-plugin-pwa-')))
    mkdirSync(join(root, 'src'))
    writeFileSync(join(root, 'index.html'), '<html><head></head><body><script type="module" src="/src/main.js"></script></body></html>')
    writeFileSync(join(root, 'src/main.js'), 'console.log("main")')
    writeFileSync(join(root, 'src/sw.js'), 'console.log(self.__WB_MANIFEST)')
  })

  afterEach(() => {
    rmSync(root, { recursive: true, force: true })
  })

  async function buildWithoutRevision(assetsDir: string) {
    let urls: string[] | undefined
    const manifestTransforms: ManifestTransform[] = [(manifest) => {
      urls = manifest.filter(({ revision }) => revision === null).map(({ url }) => url)
      return { manifest }
    }]
    await build({
      root,
      configFile: false,
      logLevel: 'silent',
      build: { assetsDir },
      plugins: [VitePWA({ strategies, srcDir: 'src', workbox: { manifestTransforms }, injectManifest: { manifestTransforms } })],
    })
    return urls
  }

  it.each(['', '.', './'])('no entries with assetsDir: "%s"', async (assetsDir) => {
    expect(await buildWithoutRevision(assetsDir)).toEqual([])
  })

  it.each(['assets', './assets'])('only hashed assets with assetsDir: "%s"', async (assetsDir) => {
    expect(await buildWithoutRevision(assetsDir)).toEqual([expect.stringMatching(/^assets\/index-[\w-]+\.js$/)])
  })
})

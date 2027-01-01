import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { build } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { afterEach, expect, it, vi } from 'vitest'

const root = resolve(__dirname, '..')
let outDir: string | undefined

afterEach(async () => {
  vi.restoreAllMocks()
  if (outDir)
    await rm(outDir, { recursive: true, force: true })
})

async function captureBuildOutput(logLevel: 'info' | 'silent') {
  const output: string[] = []
  for (const method of ['log', 'info', 'warn', 'error'] as const)
    vi.spyOn(console, method).mockImplementation((...args) => void output.push(args.join(' ')))

  outDir = await mkdtemp(join(tmpdir(), 'vite-pwa-'))
  await build({
    root,
    configFile: false,
    logLevel,
    build: { outDir, emptyOutDir: true },
    plugins: [
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'custom-sw.ts',
        injectManifest: { injectionPoint: undefined },
      }),
    ],
  })

  return output.join('\n')
}

it('service worker build follows the Vite logLevel', async () => {
  expect(await captureBuildOutput('info')).toContain('custom-sw')
  vi.restoreAllMocks()
  await rm(outDir!, { recursive: true, force: true })
  expect(await captureBuildOutput('silent')).toBe('')
}, 30_000)

import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { build } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { afterEach, expect, it, vi } from 'vitest'

type Watcher = Extract<Awaited<ReturnType<typeof build>>, { close: () => Promise<void> }>

let root: string | undefined
let watcher: Watcher | undefined

afterEach(async () => {
  await watcher?.close()
  if (root)
    await rm(root, { recursive: true, force: true })
})

it('build --watch rebuilds when only the service worker changes', async () => {
  root = await mkdtemp(join(resolve(__dirname, '..'), '.watch-'))
  const swSrc = join(root, 'src/sw.ts')
  const swDest = join(root, 'dist/sw.js')
  await mkdir(join(root, 'src'))
  await writeFile(join(root, 'index.html'), '<!doctype html><title>test</title>')
  await writeFile(swSrc, 'console.log("first")')

  watcher = await build({
    root,
    configFile: false,
    logLevel: 'silent',
    build: { watch: {} },
    plugins: [
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        injectManifest: { injectionPoint: undefined },
      }),
    ],
  }) as Watcher

  const waitForOutput = (text: string) => vi.waitFor(
    async () => expect(await readFile(swDest, 'utf-8')).toContain(text),
    { timeout: 10_000, interval: 100 },
  )

  await waitForOutput('first')
  // let the file watcher settle before changing the file
  await new Promise(r => setTimeout(r, 500))
  await writeFile(swSrc, 'console.log("second")')
  await waitForOutput('second')
}, 30_000)

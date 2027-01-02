import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createJiti } from 'jiti'
import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('brand colors on devices that automatically darken websites', () => {
  it('advertises the fixed palette in the initial HTML before Vue mounts', async () => {
    vi.stubGlobal('defineNuxtConfig', <T>(config: T) => config)
    const config = await createJiti(import.meta.url, { moduleCache: false }).import<{
      app: { head: { meta: unknown[] } }
    }>(resolve('nuxt.config.ts'), { default: true })
    expect(config.app.head.meta).toContainEqual({ name: 'color-scheme', content: 'only light' })
  })

  it('keeps the root, page shells and teleported controls on the same scheme', () => {
    const source = (path: string) => readFileSync(resolve('src', path), 'utf8')
    expect(source('assets/main.css')).toMatch(/:root\s*\{[^}]*color-scheme:\s*only light;/)
    for (const path of [
      'assets/styles/public-site.css',
      'assets/styles/admin.css',
      'components/quote/quote.css',
      'components/admin/tenders/tender-dialog.css',
    ]) {
      // A plain light declaration on a descendant can opt back into automatic inversion.
      expect(source(path)).not.toMatch(/color-scheme:\s*light;/)
    }
    expect(source('plugins/pinia.ts')).not.toContain('initTheme(')
  })
})

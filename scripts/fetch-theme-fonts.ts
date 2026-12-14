#!/usr/bin/env bun

/**
 * 下载主题字体到 `packages/styles/fonts/`，生成按字体族拆分的 @font-face CSS。
 *
 * - 只访问 Google Fonts 取字体文件与 unicode-range 切片，产物全部落盘，运行时不再依赖 CDN
 * - 每个字体族输出 `packages/styles/fonts/<slug>.css` + `packages/styles/fonts/<slug>/*.woff2`
 * - CSS 内 `font-family` 统一改成设计文档约定的名称（如 `DM Sans Variable`）
 *
 * 用法：`bun run fonts:gen [slug ...]`，传 --check 离线校验字体索引。
 */

import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

const REPO_ROOT = resolve(import.meta.dirname, '..')
const FONTS_DIR = join(REPO_ROOT, 'packages/styles/fonts')
const FONT_INDEX = join(REPO_ROOT, 'packages/styles/src/theme/font-loaders.ts')
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'

interface FontSpec {
  slug: string
  /** 设计文档里使用的字体族名 */
  family: string
  /** Google Fonts CSS2 查询参数（不含 family=） */
  query: string
}

const FONTS: readonly FontSpec[] = [
  { slug: 'cinzel', family: 'Cinzel Variable', query: 'wght@400..900' },
  { slug: 'manrope', family: 'Manrope Variable', query: 'wght@200..800' },
  { slug: 'fraunces', family: 'Fraunces Variable', query: 'ital,wght@0,100..900;1,100..900' },
  { slug: 'instrument-serif', family: 'Instrument Serif', query: 'ital@0;1' },
  {
    slug: 'dm-sans',
    family: 'DM Sans Variable',
    query: 'ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000'
  },
  { slug: 'noto-sans-sc', family: 'Noto Sans SC Variable', query: 'wght@100..900' },
  { slug: 'noto-serif-sc', family: 'Noto Serif SC Variable', query: 'wght@200..900' },
  {
    slug: 'bricolage-grotesque',
    family: 'Bricolage Grotesque Variable',
    query: 'opsz,wdth,wght@12..96,75..100,200..800'
  },
  {
    slug: 'plus-jakarta-sans',
    family: 'Plus Jakarta Sans Variable',
    query: 'ital,wght@0,200..800;1,200..800'
  },
  { slug: 'syne', family: 'Syne Variable', query: 'wght@400..800' },
  { slug: 'ibm-plex-mono', family: 'IBM Plex Mono', query: 'wght@400;500;600;700' },
  { slug: 'outfit', family: 'Outfit Variable', query: 'wght@100..900' },
  { slug: 'geist', family: 'Geist Variable', query: 'wght@100..900' },
  { slug: 'geist-mono', family: 'Geist Mono Variable', query: 'wght@100..900' },
  {
    slug: 'playfair-display',
    family: 'Playfair Display Variable',
    query: 'ital,wght@0,400..900;1,400..900'
  },
  { slug: 'crimson-pro', family: 'Crimson Pro Variable', query: 'ital,wght@0,200..900;1,200..900' },
  {
    slug: 'archivo-narrow',
    family: 'Archivo Narrow Variable',
    query: 'ital,wght@0,400..700;1,400..700'
  },
  {
    slug: 'bodoni-moda',
    family: 'Bodoni Moda Variable',
    query: 'ital,opsz,wght@0,6..96,400..900;1,6..96,400..900'
  },
  { slug: 'jost', family: 'Jost Variable', query: 'ital,wght@0,100..900;1,100..900' },
  { slug: 'azeret-mono', family: 'Azeret Mono Variable', query: 'ital,wght@0,100..900;1,100..900' },
  { slug: 'anton', family: 'Anton', query: 'wght@400' },
  {
    slug: 'archivo',
    family: 'Archivo Variable',
    query: 'ital,wdth,wght@0,62..125,100..900;1,62..125,100..900'
  },
  { slug: 'space-grotesk', family: 'Space Grotesk Variable', query: 'wght@300..700' },
  { slug: 'oxanium', family: 'Oxanium Variable', query: 'wght@200..800' },
  {
    slug: 'chakra-petch',
    family: 'Chakra Petch',
    query: 'ital,wght@0,300;0,400;0,500;0,600;0,700;1,300;1,400;1,500;1,600;1,700'
  },
  {
    slug: 'jetbrains-mono',
    family: 'JetBrains Mono Variable',
    query: 'ital,wght@0,100..800;1,100..800'
  },
  { slug: 'share-tech-mono', family: 'Share Tech Mono', query: 'wght@400' },
  { slug: 'alegreya', family: 'Alegreya Variable', query: 'ital,wght@0,400..900;1,400..900' },
  { slug: 'karla', family: 'Karla Variable', query: 'ital,wght@0,200..800;1,200..800' },
  { slug: 'chivo-mono', family: 'Chivo Mono Variable', query: 'ital,wght@0,100..900;1,100..900' },
  {
    slug: 'source-serif-4',
    family: 'Source Serif 4 Variable',
    query: 'ital,opsz,wght@0,8..60,200..900;1,8..60,200..900'
  },
  {
    slug: 'inter',
    family: 'Inter Variable',
    query: 'ital,opsz,wght@0,14..32,100..900;1,14..32,100..900'
  },
  {
    slug: 'familjen-grotesk',
    family: 'Familjen Grotesk Variable',
    query: 'ital,wght@0,400..700;1,400..700'
  }
]

const CSS_URL = (spec: FontSpec) =>
  `https://fonts.googleapis.com/css2?family=${encodeURIComponent(spec.family.replace(/ Variable$/, ''))}:${spec.query}&display=swap`

async function fetchWithRetry(url: string, init?: RequestInit, attempts = 4): Promise<Response> {
  let lastError: unknown
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, init)
      if (response.ok) return response
      lastError = new Error(`${response.status} ${response.statusText}`)
    } catch (error) {
      lastError = error
    }
    await new Promise((resolve) => setTimeout(resolve, 300 * attempt))
  }
  throw lastError
}

async function fetchCss(spec: FontSpec): Promise<string> {
  const response = await fetchWithRetry(CSS_URL(spec), {
    headers: { 'User-Agent': UA, Accept: 'text/css,*/*;q=0.1' }
  })
  return response.text()
}

async function mapWithConcurrency<T>(
  items: readonly T[],
  limit: number,
  worker: (item: T) => Promise<void>
): Promise<void> {
  let cursor = 0
  const run = async () => {
    while (cursor < items.length) {
      const item = items[cursor]!
      cursor += 1
      await worker(item)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run))
}

async function downloadFonts(spec: FontSpec): Promise<void> {
  const css = await fetchCss(spec)
  const dir = join(FONTS_DIR, spec.slug)
  await mkdir(dir, { recursive: true })

  const urls = [...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.woff2)\)/g)].map(
    (match) => match[1]!
  )
  const uniqueUrls = [...new Set(urls)]
  if (!uniqueUrls.length) throw new Error(`${spec.family} 未返回 woff2 字体`)
  const localNames = new Map<string, string>()

  await mapWithConcurrency(uniqueUrls, 8, async (url) => {
    const filename = `${spec.slug}-${String(localNames.size + 1).padStart(3, '0')}.woff2`
    localNames.set(url, filename)
    const response = await fetchWithRetry(url, undefined, 5)
    const data = Buffer.from(await response.arrayBuffer())
    if (data.toString('ascii', 0, 4) !== 'wOF2') throw new Error(`${filename} 不是有效的 woff2`)
    await writeFile(join(dir, filename), data)
  })

  let output = css.replace(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.woff2)\)/g, (_raw, url) => {
    return `url(./${spec.slug}/${localNames.get(url)})`
  })
  output = output.replace(/font-family:\s*'[^']+';/g, `font-family: '${spec.family}';`)
  output = `/* ${spec.family} — 本地字体，来源 Google Fonts（OFL） */\n${output}`

  await writeFile(join(FONTS_DIR, `${spec.slug}.css`), output)
  console.log(`[fetch-theme-fonts] ${spec.family}: ${uniqueUrls.length} 个 woff2`)
}

function fontIndex(): string {
  const entries = FONTS.map(
    ({ family, slug }) =>
      `  ${family.includes(' ') ? "'" + family + "'" : family}: () => import('@veltra/styles/fonts/${slug}.css')`
  )
  return [
    '// 由 bun run fonts:gen 生成。静态导入路径供打包器按字族拆分。',
    'export const fontLoaders: Record<string, () => Promise<unknown>> = {',
    entries.join(',\n'),
    '}',
    ''
  ].join('\n')
}

async function main(): Promise<void> {
  const names = new Set(process.argv.slice(2))
  if (names.has('--check')) {
    if ((await readFile(FONT_INDEX, 'utf8')) !== fontIndex()) {
      throw new Error('字体索引与 FONTS 不一致，请运行 bun run fonts:gen <slug>')
    }
    await mapWithConcurrency(FONTS, 4, async ({ slug, family }) => {
      const css = await readFile(join(FONTS_DIR, slug + '.css'), 'utf8')
      const urls = [...css.matchAll(/url\(([^)]+)\)/g)]
      if (!css.includes(`font-family: '${family}'`) || !urls.length) {
        throw new Error(`字体声明不完整：${slug}.css`)
      }
      await mapWithConcurrency(urls, 8, async ([, url]) => {
        if (!url?.startsWith('./' + slug + '/')) throw new Error('字体应使用本地路径：' + url)
        await access(join(FONTS_DIR, url))
      })
    })
    return
  }
  const selected = FONTS.filter((spec) => !names.size || names.has(spec.slug))
  if (names.size && names.size !== selected.length) throw new Error('存在未注册的字体 slug')
  await mkdir(FONTS_DIR, { recursive: true })
  await mapWithConcurrency(selected, 1, downloadFonts)
  await writeFile(FONT_INDEX, fontIndex())
  console.log('[fetch-theme-fonts] 完成')
}

if (import.meta.main) {
  await main()
}

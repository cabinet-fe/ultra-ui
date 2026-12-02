#!/usr/bin/env bun

/**
 * 校验样式约定：
 * 1. 组件样式跟随：凡同时含 `style.ts` 的组件目录，其一级 `.vue` 文件必须在
 *    script 首部 `import './style'`——样式经 ESM sideEffects 挂在组件模块自身，
 *    tree-shake 与组件同粒度，宿主显式导入组件即可，无需 resolver / 手动引样式。
 * 2. `-webkit-backdrop-filter` 必须排在无前缀 `backdrop-filter` 之前：
 *    lightningcss 1.33 压缩同规则内「无前缀在前、前缀在后」的声明时，会把无前缀
 *    声明当重复项丢弃，导致宿主只留下 Chrome / Firefox 不识别的 `-webkit-` 版本。
 *    （parcel-bundler/lightningcss#1327）
 *
 * 用法：bun run style:check（接入 ci:verify）
 */

import { readdir, readFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'

const REPO_ROOT = resolve(import.meta.dirname, '..')

const PACKAGES = ['desktop', 'ai', 'sheet', 'mobile'] as const

const STYLE_IMPORT_RE = /import\s+['"]\.\/style(\.ts)?['"]/

interface ComponentDir {
  dir: string
  /** 目录下一级 .vue 文件（含文件名） */
  sfcs: string[]
}

/** 收集含 `style.ts` 的组件目录及其一级 .vue 文件 */
async function collectComponentDirs(root: string): Promise<ComponentDir[]> {
  const entries = await readdir(root, { withFileTypes: true })
  const groups = await Promise.all(
    entries
      .filter((entry) => entry.isDirectory())
      .map(async (entry) => {
        const dir = join(root, entry.name)
        const [nested, files, hasStyle] = await Promise.all([
          collectComponentDirs(dir),
          readdir(dir),
          readFile(join(dir, 'style.ts'), 'utf8').then(
            () => true,
            () => false
          )
        ])
        const sfcs = files.filter((file) => file.endsWith('.vue')).map((file) => join(dir, file))
        return hasStyle ? [{ dir, sfcs }, ...nested] : nested
      })
  )

  return groups.flat()
}

/** 递归收集指定扩展名的文件，跳过 node_modules 与 dist */
async function collectFiles(root: string, extension: string): Promise<string[]> {
  const entries = await readdir(root, { withFileTypes: true })
  const groups = await Promise.all(
    entries.map(async (entry) => {
      const path = join(root, entry.name)
      if (entry.isDirectory()) {
        return entry.name === 'node_modules' || entry.name === 'dist'
          ? []
          : collectFiles(path, extension)
      }
      return entry.name.endsWith(extension) ? [path] : []
    })
  )
  return groups.flat()
}

/** 返回同一规则块内排在无前缀声明之后的 `-webkit-backdrop-filter` 行号（1 起） */
function findBackdropFilterOrderViolations(src: string): number[] {
  const violations: number[] = []
  // 每个 `{}` 块记录是否已出现无前缀声明；栈顶代表文件顶层
  const blocks = [false]

  src.split('\n').forEach((line, index) => {
    const declaration = line.match(/^\s*(-webkit-)?backdrop-filter\s*:/)
    if (declaration) {
      const block = blocks.length - 1
      if (declaration[1]) {
        if (blocks[block]) violations.push(index + 1)
      } else {
        blocks[block] = true
      }
    }

    for (const char of line) {
      if (char === '{') blocks.push(false)
      else if (char === '}' && blocks.length > 1) blocks.pop()
    }
  })

  return violations
}

async function main(): Promise<void> {
  const dirs = (
    await Promise.all(
      PACKAGES.map(async (pkg) =>
        collectComponentDirs(join(REPO_ROOT, 'packages', pkg, 'src', 'components'))
      )
    )
  ).flat()

  const missing = (
    await Promise.all(
      dirs.flatMap(({ sfcs }) =>
        sfcs.map(async (sfc) => {
          const src = await readFile(sfc, 'utf8')
          return STYLE_IMPORT_RE.test(src) ? undefined : relative(REPO_ROOT, sfc)
        })
      )
    )
  ).filter((path) => path !== undefined)

  if (missing.length > 0) {
    console.error(
      "[check-component-styles] 以下组件 SFC 缺少 `import './style'`，样式不会随组件按需加载：\n" +
        missing.map((path) => `  - ${path}`).join('\n')
    )
    process.exit(1)
  }

  const scssFiles = await collectFiles(join(REPO_ROOT, 'packages'), '.scss')
  const orderViolations = (
    await Promise.all(
      scssFiles.map(async (file) => {
        const src = await readFile(file, 'utf8')
        return findBackdropFilterOrderViolations(src).map(
          (line) => `${relative(REPO_ROOT, file)}:${line}`
        )
      })
    )
  ).flat()

  if (orderViolations.length > 0) {
    console.error(
      '[check-component-styles] 以下样式把 `-webkit-backdrop-filter` 写在 `backdrop-filter` 之后，' +
        'lightningcss 压缩会丢弃无前缀声明，Chrome / Firefox 毛玻璃失效；请把前缀声明放在前面：\n' +
        orderViolations.map((path) => `  - ${path}`).join('\n')
    )
    process.exit(1)
  }

  console.log('[check-component-styles] ok')
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error)
  console.error(`[check-component-styles] ${message}`)
  process.exit(1)
})

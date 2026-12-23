import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'

import * as ts from 'typescript'
import { registerTS } from 'vue/compiler-sfc'

type ExportTarget = string | { [condition: string]: ExportTarget }
type PackageJson = {
  exports?: Record<string, ExportTarget> | string
  types?: string
  typings?: string
  main?: string
}

const CONDITIONS = ['veltra-dev', 'types', 'import', 'default']
const CANDIDATE_EXTS = ['', '.ts', '.tsx', '.d.ts', '/index.ts', '/index.tsx', '/index.d.ts']

function pickCondition(target: ExportTarget | undefined): string | undefined {
  if (!target) return
  if (typeof target === 'string') return target
  for (const cond of CONDITIONS) {
    const resolved = pickCondition(target[cond])
    if (resolved) return resolved
  }
}

function isFile(file: string): boolean {
  try {
    return statSync(file).isFile()
  } catch {
    return false
  }
}

function resolveWithExt(base: string): string | undefined {
  const stripped = base.replace(/\.[cm]?js$/, '')
  for (const ext of CANDIDATE_EXTS) {
    const cand = ext ? stripped + ext : base
    if (isFile(cand)) return cand
  }
}

function resolveFromPackageJson(pkgDir: string, subpath: string): string | undefined {
  const pkgPath = join(pkgDir, 'package.json')
  if (!isFile(pkgPath)) return
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as PackageJson
  const { exports } = pkg

  if (exports && typeof exports === 'object') {
    const exact = pickCondition(exports[subpath])
    if (exact) {
      const hit = resolveWithExt(resolve(pkgDir, exact))
      if (hit) return hit
    }
    for (const [pattern, target] of Object.entries(exports)) {
      const star = pattern.indexOf('*')
      if (star === -1) continue
      const prefix = pattern.slice(0, star)
      const suffix = pattern.slice(star + 1)
      if (!subpath.startsWith(prefix) || !subpath.endsWith(suffix)) continue
      const matched = subpath.slice(prefix.length, subpath.length - suffix.length)
      const raw = pickCondition(target)
      if (!raw) continue
      const hit = resolveWithExt(resolve(pkgDir, raw.replace('*', matched)))
      if (hit) return hit
    }
  }

  if (subpath === '.') {
    const entry = pkg.types ?? pkg.typings ?? (typeof exports === 'string' ? exports : pkg.main)
    if (entry) return resolveWithExt(resolve(pkgDir, entry))
  }
  return resolveWithExt(resolve(pkgDir, subpath))
}

function findPackageDir(pkgName: string, containingFile: string): string | undefined {
  let dir = dirname(containingFile)
  while (true) {
    const candidate = join(dir, 'node_modules', pkgName)
    if (existsSync(join(candidate, 'package.json'))) return candidate
    const parent = dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  try {
    const req = createRequire(containingFile)
    return dirname(req.resolve(`${pkgName}/package.json`))
  } catch {
    return
  }
}

function splitSpecifier(source: string): [pkgName: string, subpath: string] {
  const parts = source.split('/')
  const pkgLen = source.startsWith('@') ? 2 : 1
  const pkgName = parts.slice(0, pkgLen).join('/')
  const rest = parts.slice(pkgLen).join('/')
  return [pkgName, rest ? `./${rest}` : '.']
}

const sys = {
  fileExists: isFile,
  readFile: (file: string) => readFileSync(file, 'utf8'),
  realpath: realpathSync,
  useCaseSensitiveFileNames: process.platform === 'linux'
}

const tsShim = {
  ...ts,
  sys,
  findConfigFile: () => undefined,
  resolveModuleName(source: string, containingFile: string) {
    const [pkgName, subpath] = splitSpecifier(source)
    const pkgDir = findPackageDir(pkgName, containingFile)
    const resolvedFileName = pkgDir ? resolveFromPackageJson(pkgDir, subpath) : undefined
    return resolvedFileName ? { resolvedModule: { resolvedFileName } } : {}
  }
}

let registered = false

/**
 * TS 7.1 主入口不再导出 JS 编译器 API，@vue/compiler-sfc 解析跨包导入类型时
 * 会因缺少 `ts.sys` / `ts.resolveModuleName` 报错。此处仅注册最小解析适配，
 * 避免为构建 Vue 包额外保留 `@typescript/typescript6`。
 */
export function registerSfcTsResolver(): void {
  if (registered) return
  registered = true
  registerTS(() => tsShim)
}

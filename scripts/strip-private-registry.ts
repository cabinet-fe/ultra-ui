#!/usr/bin/env bun

// 公开发布前移除私有源配置。本地发版依赖各包 publishConfig.registry 指向私有源；
// changesets 3 会把该字段展开成 npm publish --registry，若不在 CI 里清掉，
// 公开发布会跟着发到私有源。此脚本只在 CI 工作区生效，不提交。
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PACKAGES_DIR = join(REPO_ROOT, 'packages')

type PackageJson = { name?: string; private?: boolean; publishConfig?: Record<string, unknown> }

async function main(): Promise<void> {
  const entries = await readdir(PACKAGES_DIR, { withFileTypes: true })
  const writes: Array<Promise<void>> = []

  for (const entry of entries) {
    if (!entry.isDirectory()) continue

    const path = join(PACKAGES_DIR, entry.name, 'package.json')
    const json = JSON.parse(await readFile(path, 'utf8')) as PackageJson

    if (!json.publishConfig || json.private === true) continue

    delete json.publishConfig.registry
    delete json.publishConfig['@veltra:registry']
    if (Object.keys(json.publishConfig).length === 0) delete json.publishConfig

    console.log(`[strip-private-registry] ${json.name ?? entry.name} → npmjs`)
    writes.push(writeFile(path, `${JSON.stringify(json, null, 2)}\n`, 'utf8'))
  }

  await Promise.all(writes)
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error)
  console.error(`[strip-private-registry] ${message}`)
  process.exit(1)
})

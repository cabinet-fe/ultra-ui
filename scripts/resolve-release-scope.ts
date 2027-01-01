#!/usr/bin/env bun

import { spawnSync } from 'node:child_process'
import { appendFile, mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// 解析本次发布范围，release workflow 据此收窄构建 / 测试 / tarball 校验。
// 写入 GITHUB_OUTPUT：
//   packages  待发布包名；空串表示没有待发布的包
//   filters   构建范围的 `vp run --filter` 参数：待发布包 + 其内部依赖闭包
//   testPaths 待发布包目录 + 构建闭包内私包目录，作 `vp test` 的文件过滤
//
// 发布范围以 `changeset publish-plan` 为准：它与 `changeset publish` 共用同一套判定
// （本地版本不在 registry 上即待发布），构建范围因此恒为实际发布范围的超集，
// 不会出现「被跳过构建的包以 src-only tarball 发布」（mobile 1.1.0 事故根因是手写排除清单）。
//
// 闭包含 peerDependencies：`vp run --filter <包>...` 不跟进 peer，而 node 环境的测试按 dist 解析内部包。
// 私包（ofd-core / ui-shared）不进入待发布清单，但其单测随消费包的发布测试一起跑。
const __dirname = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(__dirname, '..')
const PACKAGES_DIR = join(REPO_ROOT, 'packages')
const INTERNAL_SCOPE = '@veltra/'
const DEPENDENCY_FIELDS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies'
] as const

type PackageJson = { name?: string; private?: boolean } & {
  [K in (typeof DEPENDENCY_FIELDS)[number]]?: Record<string, string>
}

type WorkspacePackage = { directory: string; private: boolean; internalDependencies: string[] }

type PublishPlanEntry = { kind: 'publish' | 'tag-only'; name: string }

async function readWorkspacePackages(): Promise<Map<string, WorkspacePackage>> {
  const entries = await readdir(PACKAGES_DIR, { withFileTypes: true })
  const packages = await Promise.all(
    entries
      .filter((entry) => entry.isDirectory())
      .map(async (entry) => {
        const json = JSON.parse(
          await readFile(join(PACKAGES_DIR, entry.name, 'package.json'), 'utf8')
        ) as PackageJson

        if (!json.name?.startsWith(INTERNAL_SCOPE)) {
          return null
        }

        const internalDependencies = DEPENDENCY_FIELDS.flatMap((field) =>
          Object.keys(json[field] ?? {}).filter((name) => name.startsWith(INTERNAL_SCOPE))
        )

        return {
          name: json.name,
          directory: `packages/${entry.name}`,
          private: json.private === true,
          internalDependencies
        }
      })
  )

  return new Map(
    packages
      .filter((pkg): pkg is NonNullable<typeof pkg> => pkg !== null)
      .map((pkg) => [pkg.name, pkg])
  )
}

function collectBuildScope(
  release: readonly string[],
  workspace: ReadonlyMap<string, WorkspacePackage>
): string[] {
  const scope = new Set<string>()
  const queue = [...release]

  while (queue.length > 0) {
    const name = queue.pop()!

    if (scope.has(name)) {
      continue
    }

    const pkg = workspace.get(name)

    if (!pkg) {
      throw new Error(`${name} 不在 packages/ 下，无法确定构建范围`)
    }

    scope.add(name)
    queue.push(...pkg.internalDependencies)
  }

  return [...scope].toSorted()
}

async function readPublishPlan(): Promise<string[]> {
  const outputDir = await mkdtemp(join(tmpdir(), 'veltra-publish-plan-'))

  try {
    const result = spawnSync(
      'bun',
      ['run', 'changeset', 'publish-plan', '--output', join(outputDir, 'plan.json')],
      { cwd: REPO_ROOT, stdio: 'inherit' }
    )

    if (result.status !== 0) {
      throw new Error(`changeset publish-plan 失败（退出码 ${result.status}）`)
    }

    const { plan } = JSON.parse(await readFile(join(outputDir, 'plan.json'), 'utf8')) as {
      plan: PublishPlanEntry[][]
    }

    return plan
      .flat()
      .filter((entry) => entry.kind === 'publish')
      .map((entry) => entry.name)
      .toSorted()
  } finally {
    await rm(outputDir, { recursive: true, force: true })
  }
}

async function writeOutputs(outputs: Record<string, string>): Promise<void> {
  const file = process.env.GITHUB_OUTPUT

  if (!file) {
    return
  }

  await appendFile(
    file,
    Object.entries(outputs)
      .map(([key, value]) => `${key}=${value}\n`)
      .join('')
  )
}

async function main(): Promise<void> {
  const release = await readPublishPlan()

  if (release.length === 0) {
    console.log('[resolve-release-scope] 没有待发布的包')
    await writeOutputs({ packages: '', filters: '', testPaths: '' })
    return
  }

  const workspace = await readWorkspacePackages()
  const build = collectBuildScope(release, workspace)
  const testPackages = [...release, ...build.filter((name) => workspace.get(name)?.private)]

  console.log(`[resolve-release-scope] 待发布：${release.join(', ')}`)
  console.log(`[resolve-release-scope] 构建范围：${build.join(', ')}`)
  await writeOutputs({
    packages: release.join(' '),
    filters: build.map((name) => `--filter ${name}`).join(' '),
    testPaths: [...new Set(testPackages)].map((name) => workspace.get(name)!.directory).join(' ')
  })
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error)
  console.error(`[resolve-release-scope] ${message}`)
  process.exit(1)
})

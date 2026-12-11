#!/usr/bin/env bun
/**
 * 本地发版（默认渠道）：
 * 检查 → 升版本 → 构建测试 → normalize + 打包校验 → 提交推送 → 发布私有源 → 打 tag
 *
 * 用法：`bun run release -- [--dry-run] [--tag <dist-tag>] [--otp <code>]`
 *
 * - 私有源唯一来源是各可发布包 `publishConfig.registry`，发布命令显式带 `--@veltra:registry`
 * - 本地发版提交正文带 `[local-release]` 标记，release workflow 据此跳过公开发布
 * - 有待消费 changeset 时先 `changeset version` 并刷新 lockfile；没有时进入续发：
 *   HEAD 是本地发版提交且仍有未发布版本 → 跳过升版本与提交直接发布；上次运行中断留下的
 *   仅版本相关文件改动（package.json / CHANGELOG / lockfile / .changeset）也会被识别并续跑
 * - 打包前运行 normalize-release-manifests，把 veltra-dev 导出条件等 CI 侧改写同步到 tarball，
 *   打包完成后原样还原，发版提交只包含版本相关改动
 * - registry 上已存在的版本自动跳过；tag 只在发布成功后创建，且只推本次新建的 tag
 * - `--dry-run` 执行到打包校验并打印发布计划，然后恢复工作区，不提交、不推送、不发布
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const LOCAL_RELEASE_MARKER = '[local-release]'
const RELEASE_COMMIT_PREFIX = 'chore(release):'
const DEPENDENCY_FIELDS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies'
] as const

/** 升版本步骤可能留下的文件：中断续跑时允许工作区只含这些改动 */
const RELEASE_FILE_PATTERNS = [
  /^packages\/[^/]+\/package\.json$/,
  /^packages\/[^/]+\/CHANGELOG\.md$/,
  /^\.changeset\//,
  /^bun\.lock$/
]

type PackageJson = Record<string, any> & { name: string; version: string }

interface PackageInfo {
  dir: string
  name: string
  version: string
  manifest: PackageJson
  /** 依赖的其他可发布包名（发布拓扑排序用） */
  internalDeps: string[]
}

interface ReleaseOptions {
  dryRun: boolean
  tag?: string
  otp?: string
}

interface TarballInfo {
  pkg: PackageInfo
  file: string
  /** new = 待发布；exists = registry 已有，跳过 */
  status: 'new' | 'exists'
  fileCount: number
  sizeKb: number
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function fail(message: string): never {
  throw new Error(message)
}

async function run(command: string[], cwd: string): Promise<void> {
  console.log(`\n$ ${command.join(' ')}`)
  const subprocess = Bun.spawn(command, { cwd, stdout: 'inherit', stderr: 'inherit' })
  const code = await subprocess.exited
  if (code !== 0) fail(`${command.join(' ')} 执行失败（退出码 ${code}）`)
}

async function capture(
  command: string[],
  cwd: string
): Promise<{ code: number; stdout: string; stderr: string }> {
  const subprocess = Bun.spawn(command, { cwd, stdout: 'pipe', stderr: 'pipe' })
  const [stdout, stderr, code] = await Promise.all([
    new Response(subprocess.stdout).text(),
    new Response(subprocess.stderr).text(),
    subprocess.exited
  ])
  return { code, stdout, stderr }
}

async function git(args: string[]): Promise<string> {
  const { code, stdout, stderr } = await capture(['git', ...args], root)
  if (code !== 0) fail(`git ${args.join(' ')} 失败：${stderr.trim()}`)
  return stdout
}

function parseArgs(argv: string[]): ReleaseOptions {
  const options: ReleaseOptions = { dryRun: false }

  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index]
    if (arg === undefined || arg === '--') continue
    const next = argv[index + 1]

    if (arg === '--dry-run') {
      options.dryRun = true
    } else if (arg === '--tag') {
      if (!next) fail('--tag 需要传入 dist-tag')
      options.tag = next
      index++
    } else if (arg.startsWith('--tag=')) {
      options.tag = arg.slice('--tag='.length)
    } else if (arg === '--otp') {
      if (!next) fail('--otp 需要传入验证码')
      options.otp = next
      index++
    } else if (arg.startsWith('--otp=')) {
      options.otp = arg.slice('--otp='.length)
    } else {
      fail(`未知参数：${arg}（可用：--dry-run、--tag <dist-tag>、--otp <code>）`)
    }
  }

  return options
}

function readJson(file: string): Record<string, any> {
  return JSON.parse(readFileSync(file, 'utf-8'))
}

function readBaseBranch(): string {
  const config = readJson(join(root, '.changeset', 'config.json')) as { baseBranch?: string }
  return config.baseBranch ?? 'dev'
}

function listPackageJsonFiles(): string[] {
  return readdirSync(join(root, 'packages'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(root, 'packages', entry.name, 'package.json'))
}

function readPackages(): PackageInfo[] {
  const raw = listPackageJsonFiles().map((file) => {
    const manifest = readJson(file) as PackageJson
    return {
      dir: join(file, '..'),
      name: manifest.name,
      version: manifest.version,
      manifest,
      internalDeps: [] as string[]
    }
  })

  const publishable = raw.filter(
    (pkg) => typeof pkg.name === 'string' && pkg.manifest.private !== true
  )
  if (publishable.length === 0) fail('没有找到可发布的 packages/*/package.json')

  const names = new Set(publishable.map((pkg) => pkg.name))
  for (const pkg of publishable) {
    for (const field of DEPENDENCY_FIELDS) {
      for (const name of Object.keys(pkg.manifest[field] ?? {})) {
        if (names.has(name)) pkg.internalDeps.push(name)
      }
    }
  }

  return publishable
}

/** 私有源唯一来源：各可发布包 publishConfig.registry，缺失、不一致或指向 npmjs 即中止 */
function readRegistry(packages: PackageInfo[]): string {
  const registries = packages.map((pkg) => {
    const registry = pkg.manifest.publishConfig?.registry as string | undefined
    if (!registry) fail(`${pkg.name} 缺少 publishConfig.registry，无法确定发布目标源`)
    return registry
  })

  const unique = [...new Set(registries)]
  const registry = unique[0]
  if (unique.length !== 1 || !registry)
    fail(`各包 publishConfig.registry 不一致：${registries.join(', ')}`)
  if (registry.includes('registry.npmjs.org')) {
    fail('publishConfig.registry 指向 npmjs，公开发版应走 CI，不走本脚本')
  }
  return registry.endsWith('/') ? registry : `${registry}/`
}

function sortPackagesForPublish(packages: PackageInfo[]): PackageInfo[] {
  const pending = new Map(packages.map((pkg) => [pkg.name, pkg]))
  const sorted: PackageInfo[] = []

  while (pending.size > 0) {
    const ready = [...pending.values()].filter((pkg) =>
      pkg.internalDeps.every((dep) => !pending.has(dep))
    )
    if (ready.length === 0) fail(`检测到内部依赖循环：${[...pending.keys()].join(', ')}`)
    for (const pkg of ready) {
      sorted.push(pkg)
      pending.delete(pkg.name)
    }
  }

  return sorted
}

function pendingChangesets(): string[] {
  return readdirSync(join(root, '.changeset')).filter(
    (file) => file.endsWith('.md') && file !== 'README.md'
  )
}

// ---- 极简 semver（仅覆盖仓库内部依赖实际使用的写法：精确 / ^ / ~ / >= / *） ----

function parseVersion(version: string): [number, number, number] {
  const parts = (version.split('-')[0] ?? version).split('.').map(Number)
  const [major = -1, minor = -1, patch = -1] = parts
  if (parts.length !== 3 || [major, minor, patch].some((n) => !Number.isInteger(n) || n < 0)) {
    fail(`无法解析版本号：${version}`)
  }
  return [major, minor, patch]
}

function compareVersions(a: string, b: string): number {
  const [aMajor, aMinor, aPatch] = parseVersion(a)
  const [bMajor, bMinor, bPatch] = parseVersion(b)
  if (aMajor !== bMajor) return aMajor - bMajor
  if (aMinor !== bMinor) return aMinor - bMinor
  return aPatch - bPatch
}

function rangeSatisfies(range: string, version: string): boolean {
  const spec = range.trim()
  if (spec === '' || spec === '*' || spec === 'x') return true
  if (spec.startsWith('^')) {
    const base = spec.slice(1)
    const target = parseVersion(version)
    const [baseMajor, baseMinor] = parseVersion(base)
    if (baseMajor > 0) return target[0] === baseMajor && compareVersions(version, base) >= 0
    if (baseMinor > 0) {
      return target[0] === 0 && target[1] === baseMinor && compareVersions(version, base) >= 0
    }
    return version === base
  }
  if (spec.startsWith('~')) {
    const base = spec.slice(1)
    const [baseMajor, baseMinor] = parseVersion(base)
    const target = parseVersion(version)
    return target[0] === baseMajor && target[1] === baseMinor && compareVersions(version, base) >= 0
  }
  if (spec.startsWith('>=')) return compareVersions(version, spec.slice(2).trim()) >= 0
  return spec === version
}

function distTag(version: string, override?: string): string {
  const prereleaseName = version.match(/-([^-]+)$/)?.[1]
  const fallback = prereleaseName ? (prereleaseName.split(/[.+-]/)[0] ?? 'latest') : 'latest'
  const tag = override ?? fallback
  if (prereleaseName && tag === 'latest') fail(`预发布版本 ${version} 禁止使用 latest dist-tag`)
  return tag
}

function gitStatusFiles(): string[] {
  // -z：NUL 分隔、路径不加引号，避免切片与特殊字符解析问题
  const proc = spawnSync('git', ['status', '--porcelain', '-z'], { cwd: root })
  if (proc.status !== 0) fail(`git status 失败：${proc.stderr.toString()}`)
  const output = proc.stdout.toString()
  if (!output) return []

  const files: string[] = []
  let renamePending = false
  for (const entry of output.split('\0')) {
    if (!entry) continue
    if (renamePending) {
      renamePending = false
      continue
    }
    const path = entry.slice(3)
    if (entry.length <= 3 || !path) continue
    files.push(path)
    if (entry[0] === 'R' || entry[1] === 'R') renamePending = true
  }
  return files
}

/** 工作区改动是否全部来自上次中断的升版本（允许续跑），混入其他改动则照常中止 */
function isUnfinishedRelease(files: string[]): boolean {
  return files.length > 0 && files.every((file) => RELEASE_FILE_PATTERNS.some((p) => p.test(file)))
}

async function isVersionPublished(
  name: string,
  version: string,
  registry: string
): Promise<boolean> {
  const { code, stdout, stderr } = await capture(
    ['npm', 'view', `${name}@${version}`, 'version', '--registry', registry],
    root
  )
  if (code === 0) return stdout.trim() === version
  if (stderr.includes('E404') || !stdout.trim()) return false
  fail(`查询 ${name}@${version} 失败：${stderr.trim()}`)
}

/** Windows 下 GNU tar 会把 `C:/...` 当成远程主机，加 --force-local 按本地路径解析 */
const TAR_LOCAL_FLAGS = process.platform === 'win32' ? ['--force-local'] : []

function readTarballManifest(tarball: string): Record<string, any> {
  const proc = spawnSync('tar', [...TAR_LOCAL_FLAGS, '-xzOf', tarball, 'package/package.json'])
  if (proc.status !== 0) fail(`读取 ${tarball} manifest 失败：${proc.stderr.toString()}`)
  return JSON.parse(proc.stdout.toString())
}

function listTarballFiles(tarball: string): string[] {
  const proc = spawnSync('tar', [...TAR_LOCAL_FLAGS, '-tzf', tarball])
  if (proc.status !== 0) fail(`读取 ${tarball} 文件列表失败：${proc.stderr.toString()}`)
  return proc.stdout
    .toString()
    .trim()
    .split(/\r?\n/)
    .map((line) => line.replace(/^package\//, '').trim())
    .filter(Boolean)
}

function collectEntryTargets(value: unknown, targets: string[] = []): string[] {
  if (typeof value === 'string') {
    if (value.startsWith('./')) targets.push(value.slice(2))
    else if (!value.startsWith('#')) targets.push(value)
  } else if (Array.isArray(value)) {
    for (const item of value) collectEntryTargets(item, targets)
  } else if (value && typeof value === 'object') {
    for (const item of Object.values(value)) collectEntryTargets(item, targets)
  }
  return targets
}

/** 打包校验：依赖协议、内部依赖范围、入口文件、敏感文件逐项核对，任一项不过即中止 */
function validateTarball(
  tarball: string,
  pkg: PackageInfo,
  internalVersions: ReadonlyMap<string, string>
): string[] {
  const manifest = readTarballManifest(tarball)
  const errors: string[] = []
  if (manifest.name !== pkg.name || manifest.version !== pkg.version) {
    errors.push(`manifest（${manifest.name}@${manifest.version}）与预期不符`)
  }

  for (const field of DEPENDENCY_FIELDS) {
    const deps = manifest[field]
    if (!deps || typeof deps !== 'object') continue
    for (const [name, range] of Object.entries(deps as Record<string, unknown>)) {
      if (typeof range !== 'string') {
        errors.push(`${field}.${name} 范围不是字符串：${JSON.stringify(range)}`)
        continue
      }
      if (range.startsWith('workspace:') || range.startsWith('catalog:')) {
        errors.push(`${field}.${name} 仍是 ${range}，协议未被替换`)
        continue
      }
      const dependencyVersion = internalVersions.get(name)
      if (dependencyVersion && !rangeSatisfies(range, dependencyVersion)) {
        errors.push(`${field}.${name} 范围 ${range} 未覆盖 ${name}@${dependencyVersion}`)
      }
    }
  }

  const files = listTarballFiles(tarball)
  const fileSet = new Set(files)
  for (const file of files) {
    const base = file.split('/').pop() ?? ''
    if (base === '.npmrc' || base.startsWith('.env')) errors.push(`含敏感文件 ${file}`)
  }

  const entries = collectEntryTargets([
    manifest.main,
    manifest.module,
    manifest.types,
    manifest.bin,
    manifest.exports
  ])
  for (const entry of entries) {
    if (entry.includes('*')) {
      const prefix = entry.slice(0, entry.indexOf('*'))
      if (!files.some((file) => file.startsWith(prefix))) {
        errors.push(`缺少 exports 通配入口 ${entry}`)
      }
      continue
    }
    if (entry && !fileSet.has(entry)) errors.push(`缺少入口文件 ${entry}`)
  }

  return errors
}

function publishCommand(
  tarball: string,
  registry: string,
  scope: string | null,
  tag: string,
  options: ReleaseOptions
): string[] {
  const command = ['npm', 'publish', tarball, '--registry', registry]
  // 带冒号的配置键只能写成单参数 --<scope>:registry=<url>，两段式会被 npm 当作位置参数；
  // 显式传齐 registry + scope + tag 后目标源即由参数决定，不受 .npmrc 叠加影响
  if (scope) command.push(`--${scope}:registry=${registry}`)
  command.push('--tag', tag)
  if (options.dryRun) command.push('--dry-run')
  if (options.otp) command.push('--otp', options.otp)
  return command
}

/** 打包前套用 CI 的 manifest 规范化（去掉 veltra-dev 条件、私有 devDependency），打包后原样还原 */
async function withNormalizedManifests<T>(action: () => Promise<T>): Promise<T> {
  const files = listPackageJsonFiles()
  const originals = files.map((file) => [file, readFileSync(file, 'utf-8')] as const)

  await run(['bun', 'run', 'scripts/normalize-release-manifests.ts'], root)

  try {
    return await action()
  } finally {
    for (const [file, content] of originals) writeFileSync(file, content)
  }
}

function commitSubject(packages: PackageInfo[]): string {
  const versions = [...new Set(packages.map((pkg) => pkg.version))]
  const onlyVersion = versions[0]
  if (versions.length === 1 && onlyVersion) return `${RELEASE_COMMIT_PREFIX} 发布 v${onlyVersion}`
  if (packages.length <= 3) {
    return `${RELEASE_COMMIT_PREFIX} 发布 ${packages
      .map((pkg) => `${pkg.name}@${pkg.version}`)
      .join(', ')}`
  }
  return `${RELEASE_COMMIT_PREFIX} 发布 ${packages.length} 个包`
}

async function main(): Promise<number> {
  const options = parseArgs(Bun.argv.slice(2))
  const branch = readBaseBranch()

  // ---- 1. 前置检查 ----
  console.log('[1/7] 前置检查')
  const dirtyFiles = gitStatusFiles()
  const unfinishedRelease = dirtyFiles.length > 0 && isUnfinishedRelease(dirtyFiles)
  if (dirtyFiles.length > 0 && !unfinishedRelease) {
    fail('工作区不干净：发版要求干净工作区（含未跟踪文件）\n' + dirtyFiles.join('\n'))
  }

  const currentBranch = (await git(['branch', '--show-current'])).trim()
  if (currentBranch !== branch) fail(`当前分支 ${currentBranch} 不是发版分支 ${branch}`)

  await git(['fetch', 'origin', branch])
  const behind = Number((await git(['rev-list', '--count', `HEAD..origin/${branch}`])).trim())
  if (behind > 0) fail(`本地落后 origin/${branch} ${behind} 个提交，先拉取再发版`)

  const packages = readPackages()
  const registry = readRegistry(packages)
  const scope = packages[0]?.name.startsWith('@') ? (packages[0].name.split('/')[0] ?? null) : null
  if (scope && packages.some((pkg) => !pkg.name.startsWith(`${scope}/`))) {
    fail('存在多个 scope 的包，发布命令无法统一 --<scope>:registry')
  }

  await run(['npm', 'ping', '--registry', registry], root)
  const whoami = await capture(['npm', 'whoami', '--registry', registry], root)
  if (whoami.code !== 0) {
    fail(`未登录私有源（npm whoami 失败）：请先执行 npm login --registry ${registry}`)
  }
  console.log(`已登录：${whoami.stdout.trim()} → ${registry}`)

  // ---- 2. 升版本（或续发） ----
  console.log('\n[2/7] 升版本')
  const changesets = pendingChangesets()
  const headMessage = (await git(['log', '-1', '--format=%B'])).trim()
  const isResumeCommit = headMessage.includes(LOCAL_RELEASE_MARKER)
  let skipVersionAndCommit = false

  if (changesets.length > 0) {
    await run(['bunx', 'changeset', 'version'], root)
    await run(['bun', 'install'], root)
  } else if (isResumeCommit || unfinishedRelease) {
    console.log(
      isResumeCommit
        ? 'HEAD 是本地发版提交，进入续发'
        : '检测到上次中断的升版本改动，跳过 changeset version 续跑'
    )
    skipVersionAndCommit = isResumeCommit
  } else {
    console.error('没有待发布的改动（无待消费 changeset，HEAD 也不是本地发版提交）')
    return 1
  }

  const versionPackages = readPackages()
  const ordered = sortPackagesForPublish(versionPackages)
  const internalVersions = new Map(ordered.map((pkg) => [pkg.name, pkg.version]))
  const versions = [...new Set(ordered.map((pkg) => pkg.version))]
  const uniqueTag = versions.length === 1 && versions[0] ? distTag(versions[0], options.tag) : null
  console.log(
    versions.length === 1
      ? `目标版本 ${versions[0]}，dist-tag ${uniqueTag}`
      : `多版本发布：${ordered.map((pkg) => `${pkg.name}@${pkg.version}`).join(', ')}`
  )

  // ---- 3. 构建 ----
  console.log('\n[3/7] 构建')
  await run(['bun', 'run', 'build:packages'], root)
  await run(['bun', 'run', 'test'], root)

  // ---- 4. 打包校验 ----
  console.log('\n[4/7] 打包校验')
  const packDir = mkdtempSync(join(tmpdir(), 'veltra-release-'))

  let tarballs: TarballInfo[]
  try {
    await withNormalizedManifests(async () => {
      for (const pkg of ordered) {
        await run(['bun', 'pm', 'pack', '--destination', packDir], pkg.dir)
      }
    })

    // 本地校验（tarball 定位 + manifest 核对）先行，慢速的存在性查询再并发执行：
    // 私有源单次元数据请求可达数十秒，逐包串行仅这一步就可能等数分钟
    const localChecked = ordered.map((pkg) => {
      const tarball = readdirSync(packDir)
        .filter((file) => file.endsWith('.tgz'))
        .map((file) => join(packDir, file))
        .find((file) => readTarballManifest(file).name === pkg.name)
      if (!tarball) fail(`未找到 ${pkg.name} 的 tarball`)

      const errors = validateTarball(tarball, pkg, internalVersions)
      if (errors.length > 0)
        fail(`${pkg.name}@${pkg.version} tarball 校验失败：\n${errors.join('\n')}`)
      return { pkg, file: tarball }
    })

    tarballs = await Promise.all(
      localChecked.map(async ({ pkg, file }) => {
        const published = await isVersionPublished(pkg.name, pkg.version, registry)
        console.log(
          `${published ? '跳过（已发布）' : '校验通过'}：${pkg.name}@${pkg.version} → ${file}`
        )
        return {
          pkg,
          file,
          status: published ? ('exists' as const) : ('new' as const),
          fileCount: listTarballFiles(file).length,
          sizeKb: statSync(file).size / 1024
        }
      })
    )

    // 发布命令校验只对第一个待发布包做一次：命令形态（registry / scope / dist-tag 参数）
    // 对所有包一致，npm 的参数与目标源解析不随包变化，逐包重复在慢速源上是纯等待
    const firstNew = tarballs.find((item) => item.status === 'new')
    if (firstNew) {
      const tag = uniqueTag ?? distTag(firstNew.pkg.version, options.tag)
      const { code, stderr } = await capture(
        publishCommand(firstNew.file, registry, scope, tag, { ...options, dryRun: true }),
        firstNew.pkg.dir
      )
      if (code !== 0) {
        fail(`${firstNew.pkg.name} 发布命令校验失败：\n${stderr.trim()}`)
      }
    }
  } catch (error) {
    rmSync(packDir, { recursive: true, force: true })
    throw error
  }

  if (options.dryRun) {
    console.log('\n—— 发布计划（dry-run，工作区将恢复原样）——')
    console.log(`registry: ${registry}`)
    for (const { pkg, status, fileCount, sizeKb } of tarballs) {
      const tag = uniqueTag ?? distTag(pkg.version, options.tag)
      console.log(
        `  ${pkg.name}@${pkg.version}  ${status === 'exists' ? '跳过（已发布）' : `待发布 ${tag}`}  ` +
          `${fileCount} 个文件，${sizeKb.toFixed(1)} KB`
      )
    }
    rmSync(packDir, { recursive: true, force: true })

    console.log('\n恢复工作区')
    await git(['restore', '--staged', '--worktree', '.'])
    const cleaned = await capture(['git', 'clean', '-fd'], root)
    if (cleaned.stdout.trim()) console.log(cleaned.stdout.trim())
    console.log('\ndry-run 完成，未提交、未推送、未发布')
    return 0
  }

  // ---- 5. 提交并推送（续发且 HEAD 已是发版提交时跳过） ----
  if (!skipVersionAndCommit) {
    console.log('\n[5/7] 提交并推送')
    await git(['add', '-A'])
    console.log((await git(['status', '--short'])).trim())

    const body = [
      `${LOCAL_RELEASE_MARKER} 仅发布到 ${registry}，跳过公开发布 CI`,
      ...ordered.map((pkg) => `${pkg.name}@${pkg.version}`)
    ].join('\n')
    await run(['git', 'commit', '-m', commitSubject(ordered), '-m', body], root)
    await run(['git', 'push', 'origin', `HEAD:${branch}`], root)
  } else {
    const unpushed = Number((await git(['rev-list', '--count', `origin/${branch}..HEAD`])).trim())
    if (unpushed > 0) await run(['git', 'push', 'origin', `HEAD:${branch}`], root)
  }
  const commitHash = (await git(['rev-parse', '--short', 'HEAD'])).trim()

  // ---- 6. 发布 ----
  console.log('\n[6/7] 发布')
  const results: Array<{ pkg: PackageInfo; tag: string; status: '已发布' | '跳过' }> = []
  for (const { pkg, file, status } of tarballs) {
    const tag = uniqueTag ?? distTag(pkg.version, options.tag)
    if (status === 'exists') {
      console.log(`跳过 ${pkg.name}@${pkg.version}（registry 已存在）`)
      results.push({ pkg, tag, status: '跳过' })
      continue
    }
    await run(publishCommand(file, registry, scope, tag, options), root)
    const confirmed = await isVersionPublished(pkg.name, pkg.version, registry)
    if (!confirmed) fail(`${pkg.name}@${pkg.version} 发布后 registry 查询未确认`)
    console.log(`已确认：${pkg.name}@${pkg.version}`)
    results.push({ pkg, tag, status: '已发布' })
  }
  rmSync(packDir, { recursive: true, force: true })

  // ---- 7. 打 tag 并推送 ----
  console.log('\n[7/7] 打 tag')
  const tagsBefore = new Set((await git(['tag', '--list'])).trim().split('\n'))
  await run(['bunx', 'changeset', 'git-tag'], root)
  const newTags = (await git(['tag', '--list']))
    .trim()
    .split('\n')
    .filter((name) => !tagsBefore.has(name))
  if (newTags.length > 0) {
    await run(['git', 'push', 'origin', ...newTags], root)
    console.log(`已推送 tag：${newTags.join(', ')}`)
  } else {
    console.log('没有新建 tag')
  }

  // ---- 摘要 ----
  console.log('\n—— 发版完成 ——')
  console.log(`registry: ${registry}  commit: ${commitHash}`)
  for (const { pkg, tag, status } of results) {
    console.log(`  ${pkg.name}@${pkg.version}  ${status}  ${tag}`)
  }
  return 0
}

if (import.meta.main) {
  main()
    .then((code) => process.exit(code))
    .catch((error) => {
      console.error(
        `\n发版失败：${error instanceof Error ? error.message : error}\n` +
          '已完成的步骤重跑时会自动跳过（registry 已发布的版本不再重复发布）。' +
          '修复原因后重新执行 bun run release 续发。'
      )
      process.exit(1)
    })
}

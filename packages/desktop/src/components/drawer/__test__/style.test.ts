import { compileString, NodePackageImporter } from 'sass-embedded'
import { describe, expect, it } from 'vite-plus/test'

const repoRoot = new URL('../../../../../..', import.meta.url)

function compileStyle(filePath: string): string {
  return compileString("@use './style';", {
    syntax: 'scss',
    url: new URL('./__style_test__.scss', new URL(filePath, repoRoot)),
    importers: [new NodePackageImporter('.')]
  })
    .css.replace(/@charset[^;]*;/, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
}

function stripAtRules(source: string): string {
  let result = ''
  let index = 0
  while (index < source.length) {
    if (source[index] !== '@') {
      result += source[index++]
      continue
    }
    const brace = source.indexOf('{', index)
    if (brace === -1) break
    let depth = 1
    index = brace + 1
    while (index < source.length && depth > 0) {
      if (source[index] === '{') depth++
      else if (source[index] === '}') depth--
      index++
    }
  }
  return result
}

function parseDeclarations(body: string): Record<string, string> {
  return Object.fromEntries(
    body
      .split(';')
      .map((declaration) => declaration.trim())
      .filter(Boolean)
      .map((declaration) => {
        const colon = declaration.indexOf(':')
        return [declaration.slice(0, colon), declaration.slice(colon + 1).trim()]
      })
  )
}

function declarations(css: string, selector: string): Record<string, string> | undefined {
  for (const [, selectors, body] of stripAtRules(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const hit = selectors
      .split(',')
      .map((part) => part.trim())
      .includes(selector)
    if (hit) return parseDeclarations(body)
  }
  return undefined
}

function allDeclarations(css: string, selector: string): Record<string, string>[] {
  return [...stripAtRules(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selectors]) =>
      selectors
        .split(',')
        .map((part) => part.trim())
        .includes(selector)
    )
    .map(([, , body]) => parseDeclarations(body))
}

function atRuleBody(css: string, prelude: string): string {
  const start = css.indexOf(prelude)
  if (start === -1) return ''
  const brace = css.indexOf('{', start)
  let depth = 1
  let index = brace + 1
  while (index < css.length && depth > 0) {
    if (css[index] === '{') depth++
    else if (css[index] === '}') depth--
    index++
  }
  return css.slice(brace + 1, index - 1)
}

function expectNoBackdropFilter(css: string, selectors: string[]) {
  for (const selector of selectors) {
    for (const rule of allDeclarations(css, selector)) {
      expect(rule['backdrop-filter'], `${selector} 不应置空 backdrop-filter`).toBeUndefined()
      expect(
        rule['-webkit-backdrop-filter'],
        `${selector} 不应置空 -webkit-backdrop-filter`
      ).toBeUndefined()
    }
  }
}

const desktopDrawer = compileStyle('packages/desktop/src/components/drawer/style.scss')
const desktopDialog = compileStyle('packages/desktop/src/components/dialog/style.scss')
const desktopMessageConfirm = compileStyle(
  'packages/desktop/src/components/message-confirm/style.scss'
)
const desktopMessage = compileStyle('packages/desktop/src/components/message/style.scss')
const mobileDrawer = compileStyle('packages/mobile/src/components/drawer/style.scss')
const mobileMessageConfirm = compileStyle(
  'packages/mobile/src/components/message-confirm/style.scss'
)
const mobileMessage = compileStyle('packages/mobile/src/components/message/style.scss')
const mobileBottomSheet = compileStyle(
  'packages/mobile/src/components/_internal/bottom-sheet/style.scss'
)

const directions = ['right', 'left', 'top', 'bottom']

describe('UDrawer 样式', () => {
  it('面板使用毛玻璃表面', () => {
    expect(declarations(desktopDrawer, '.u-drawer')).toMatchObject({
      'background-color': 'var(--u-glass-nested-bg, var(--u-bg-surface-top))',
      'backdrop-filter': 'var(--u-glass-nested-filter, var(--u-bg-filter))',
      '-webkit-backdrop-filter': 'var(--u-glass-nested-filter, var(--u-bg-filter))'
    })
  })

  it('进出过渡态保留毛玻璃滤镜，不置空 backdrop-filter', () => {
    const selectors = directions.flatMap((direction) => [
      `.drawer-slide-${direction}-enter-active`,
      `.drawer-slide-${direction}-leave-active`
    ])
    expectNoBackdropFilter(desktopDrawer, selectors)
    expect(declarations(desktopDrawer, '.drawer-slide-right-enter-active')).toMatchObject({
      'will-change': 'transform'
    })
  })

  it('不支持滤镜与减弱透明偏好时保留降级回退', () => {
    const supportsBody = atRuleBody(
      desktopDrawer,
      '@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))'
    )
    expect(supportsBody).not.toBe('')
    expect(declarations(supportsBody, '.u-drawer')).toMatchObject({
      'background-color': 'var(--u-bg-color-top)',
      '-webkit-backdrop-filter': 'none',
      'backdrop-filter': 'none'
    })

    const reducedBody = atRuleBody(desktopDrawer, '@media (prefers-reduced-transparency: reduce)')
    expect(reducedBody).not.toBe('')
    expect(declarations(reducedBody, '.u-drawer')).toMatchObject({
      'background-color': 'var(--u-bg-color-top)',
      '-webkit-backdrop-filter': 'none',
      'backdrop-filter': 'none'
    })
  })
})

describe('其他浮层过渡态不置空毛玻璃滤镜', () => {
  it('desktop dialog', () => {
    expectNoBackdropFilter(desktopDialog, [
      '.u-dialog.fade-scale-enter-active',
      '.u-dialog.fade-scale-leave-active',
      '.u-dialog.spring-enter-active',
      '.u-dialog.spring-leave-active'
    ])
  })

  it('desktop message-confirm', () => {
    expectNoBackdropFilter(desktopMessageConfirm, [
      '.message-confirm-enter-active',
      '.message-confirm-leave-active',
      '.message-confirm-enter-active .u-message-confirm__box',
      '.message-confirm-leave-active .u-message-confirm__box'
    ])
  })

  it('desktop message', () => {
    expectNoBackdropFilter(desktopMessage, [
      '.message-move',
      '.message-enter-active',
      '.message-leave-active'
    ])
  })

  it('mobile drawer 拖拽态与过渡态', () => {
    expectNoBackdropFilter(mobileDrawer, [
      '.um-drawer.is-dragging',
      ...directions.flatMap((direction) => [
        `.drawer-slide-${direction}-enter-active`,
        `.drawer-slide-${direction}-leave-active`
      ])
    ])
    expect(declarations(mobileDrawer, '.um-drawer.is-dragging')).toMatchObject({
      transition: 'none'
    })
  })

  it('mobile message-confirm', () => {
    expectNoBackdropFilter(mobileMessageConfirm, [
      '.message-confirm-enter-active',
      '.message-confirm-leave-active',
      '.message-confirm-enter-active .um-message-confirm__box',
      '.message-confirm-leave-active .um-message-confirm__box'
    ])
  })

  it('mobile message', () => {
    expectNoBackdropFilter(mobileMessage, [
      '.message-move',
      '.message-enter-active',
      '.message-leave-active'
    ])
  })

  it('mobile bottom-sheet', () => {
    expectNoBackdropFilter(mobileBottomSheet, [
      '.um-sheet-enter-active',
      '.um-sheet-leave-active',
      '.um-sheet-enter-active .um-sheet__panel',
      '.um-sheet-leave-active .um-sheet__panel'
    ])
  })
})

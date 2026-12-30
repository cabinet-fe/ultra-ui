import { compileString, NodePackageImporter } from 'sass-embedded'
import { describe, expect, it } from 'vite-plus/test'

const css = compileString("@use '../style';", {
  syntax: 'scss',
  url: new URL('./__test__.scss', import.meta.url),
  // 入口目录只用于非磁盘源码里的 pkg: 引用；这里的 pkg: 都写在磁盘上的 style.scss 里，按该文件所在目录解析
  importers: [new NodePackageImporter('.')]
}).css

/** 取指定选择器那条规则的声明表；没有这条规则时为 undefined */
function declarations(selector: string): Record<string, string> | undefined {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const body = css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .match(new RegExp(`(?:^|[{}])\\s*${escaped}\\s*\\{([^}]*)\\}`))?.[1]
  if (!body) return undefined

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

const topLabel = '.u-form-item.is-label-top .u-form-item__label'
const topRequired = `${topLabel}.is-required`

describe('UFormItem 样式', () => {
  describe('顶部布局', () => {
    it('label 用主文字色、字重 500、20/14 行高，与控件间距 8px', () => {
      const label = declarations(topLabel)!

      expect(label).toMatchObject({
        color: 'var(--u-text-color-main)',
        'font-weight': '500',
        'padding-bottom': '8px'
      })
      // 无单位比例，三档字号下按同一比例缩放
      expect(label['line-height']).toMatch(/^\d+(\.\d+)?$/)
      expect(Number(label['line-height'])).toBeCloseTo(20 / 14, 6)
    })

    it('必填星号改由 ::after 输出在文字后', () => {
      expect(declarations(`${topRequired}::before`)).toEqual({ content: 'none' })
      expect(declarations(`${topRequired}::after`)).toEqual({
        content: '"*"',
        'padding-left': '2px',
        color: 'var(--u-color-danger)'
      })
    })

    it('错误文字只在既有外高内下移', () => {
      expect(declarations('.u-form-item.is-label-top .u-form-item__error')).toEqual({
        'padding-top': '2px'
      })
    })
  })

  describe('只读态', () => {
    const readonlyLabel = '.u-form-item.is-readonly .u-form-item__label'

    it('label 退为次级色，规则排在顶部分支之后', () => {
      // 两条规则同为三个类，只读的次级色靠源序压过顶部分支的主文字色
      expect(declarations(readonlyLabel)).toEqual({ color: 'var(--u-text-color-second)' })
      expect(css.indexOf(readonlyLabel)).toBeGreaterThan(css.indexOf(topLabel))
    })

    it('值收进浅色圆角条', () => {
      expect(declarations('.u-form-item.is-readonly .u-form-item__content')).toEqual({
        padding: '4px 12px',
        color: 'var(--u-text-color-main)',
        'background-color': 'var(--u-bg-color-middle)',
        'border-radius': 'var(--u-radius-default)'
      })
    })
  })

  describe('左侧布局（基础规则现状）', () => {
    it('label', () => {
      expect(declarations('.u-form-item__label')).toMatchObject({
        color: 'var(--u-text-color-main)',
        'line-height': '1.3',
        'font-weight': '400',
        'padding-right': '8px',
        'text-align': 'right'
      })
    })

    it('必填星号仍由 ::before 输出在文字前', () => {
      expect(declarations('.u-form-item__label.is-required::before')).toEqual({
        content: '"*"',
        'padding-right': '2px',
        color: 'var(--u-color-danger)'
      })
      expect(declarations('.u-form-item__label.is-required::after')).toBeUndefined()
    })

    it('错误位外高与行高随 size 联动', () => {
      for (const size of ['small', 'default', 'large']) {
        expect(declarations(`.u-form-item--${size} .u-form-item__error`)).toMatchObject({
          height: `calc(var(--u-font-size-main-${size}) + 4px)`,
          'line-height': `calc(var(--u-font-size-main-${size}) + 2px)`,
          'font-size': `var(--u-font-size-assist-${size})`
        })
      }
    })
  })

  describe('tips 弹出层', () => {
    it('__tips 只保留不依赖祖先的限宽，字号交给 UTip 的 size 档', () => {
      // UTip 把内容 teleport 到 #pop-container，已不在 .u-form-item 子树内，
      // 任何 `.u-form-item--<size> .u-form-item__tips` 后代选择器都是死规则
      expect(declarations('.u-form-item__tips')).toEqual({ 'max-width': '250px' })
      for (const size of ['small', 'default', 'large']) {
        expect(declarations(`.u-form-item--${size} .u-form-item__tips`)).toBeUndefined()
      }
    })
  })

  describe('错误态描红覆盖', () => {
    it('包含日期范围选择器与多选级联选择器', () => {
      expect(css).toContain('.u-form-item.is-error .u-date-range-picker')
      expect(css).toContain('.u-form-item.is-error .u-cascade.is-multiple')
    })
  })
})

import { compileString } from 'sass-embedded'
import { describe, expect, it } from 'vite-plus/test'

const compileScss = (source: string) =>
  compileString(source, { syntax: 'scss', url: new URL('./__test__.scss', import.meta.url) }).css

describe('mixins', () => {
  it('is-not appends a negated state selector to the current selector', () => {
    const css = compileScss(`
      @use '../mixins' as m;

      .u-input {
        @include m.is-not(disabled) {
          &:hover {
            border-color: red;
          }
        }
      }
    `)

    expect(css).toContain('.u-input:not(.is-disabled):hover')
  })

  it('is-not supports multiple negated state selectors', () => {
    const css = compileScss(`
      @use '../mixins' as m;

      .u-expression-editor {
        @include m.is-not(disabled, readonly) {
          &:focus-within {
            border-color: red;
          }
        }
      }
    `)

    expect(css).toContain('.u-expression-editor:not(.is-disabled):not(.is-readonly):focus-within')
  })

  it('color-a and alpha compile to Chrome 102 compatible rgba(var(--u-*-rgb), opacity)', () => {
    const css = compileScss(`
      @use '../functions' as fn;

      .test {
        background-color: fn.color-a(color, 16, primary);
        border-color: fn.color-a(border, 52, color);
        color: fn.alpha(text-color-title, 0.85);
      }
    `)

    expect(css).toContain('rgba(var(--u-color-primary-rgb), 0.16)')
    expect(css).toContain('rgba(var(--u-border-color-rgb), 0.52)')
    expect(css).toContain('rgba(var(--u-text-color-title-rgb), 0.85)')
  })
})

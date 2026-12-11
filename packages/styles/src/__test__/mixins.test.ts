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

  it('border-beam emits a single masked pseudo ring and only animates on hover', () => {
    const css = compileScss(`
      @use '../mixins' as m;

      .u-card {
        @include m.border-beam(
          var(--u-card-beam-rgb, var(--u-color-primary-rgb)),
          var(--u-card-beam-width, 1.5px),
          var(--u-card-beam-duration, 1.2s)
        );
      }
    `)

    expect(css).toContain('.u-card::before')
    expect(css).toContain('padding: var(--u-card-beam-width, 1.5px)')
    expect(css).toContain('border-radius: inherit')
    expect(css).toContain('pointer-events: none')
    expect(css).toContain('z-index: 2')
    expect(css).toContain('conic-gradient(from var(--u-beam-angle, -90deg)')
    expect(css).toContain('var(--u-color-on-primary, rgb(var(--u-card-beam-rgb')
    expect(css).toContain('rgba(var(--u-card-beam-rgb, var(--u-color-primary-rgb)), 1)')
    expect(css).toContain(
      'drop-shadow(0 0 3px rgba(var(--u-card-beam-rgb, var(--u-color-primary-rgb)), 0.55))'
    )
    expect(css).toContain('mask-composite: exclude')
    expect(css).toContain('-webkit-mask-composite: xor')
    expect(css).toContain('opacity: 0')
    expect(css).toContain('.u-card:hover::before')
    // 彗星色标角度乘以 --u-beam-arc，可整体收拢；下层是静态底环
    expect(css).toContain('calc(var(--u-beam-arc, 0) * 18deg)')
    expect(css).toContain(
      'linear-gradient(rgba(var(--u-card-beam-rgb, var(--u-color-primary-rgb)), 0.32), rgba(var(--u-card-beam-rgb, var(--u-color-primary-rgb)), 0.32))'
    )
    // 只播一次，不循环
    expect(css).toContain(
      'animation: u-border-beam var(--u-card-beam-duration, 1.2s) cubic-bezier(0.33, 1, 0.68, 1) 1'
    )
    expect(css).not.toContain('infinite')
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
  })

  it('border-beam defaults to the primary token, 1.5px ring and a single 1.2s sweep', () => {
    const css = compileScss(`
      @use '../mixins' as m;

      .beam {
        @include m.border-beam;
      }
    `)

    expect(css).toContain('var(--u-color-on-primary, rgb(var(--u-color-primary-rgb)))')
    expect(css).toContain('rgba(var(--u-color-primary-rgb), 1)')
    expect(css).toContain('drop-shadow(0 0 3px rgba(var(--u-color-primary-rgb), 0.55))')
    expect(css).toContain('padding: 1.5px')
    expect(css).toContain('animation: u-border-beam 1.2s cubic-bezier(0.33, 1, 0.68, 1) 1')
  })

  it('border-beam global partial registers the angle / arc properties and keyframes once', () => {
    const css = compileScss(`
      @use '../animations/border-beam';
    `)

    expect(css).toContain('@property --u-beam-angle')
    expect(css).toContain('syntax: "<angle>"')
    expect(css).toContain('initial-value: -90deg')
    expect(css).toContain('@property --u-beam-arc')
    expect(css).toContain('syntax: "<number>"')
    expect(css).toContain('initial-value: 0')
    expect(css).toContain('@keyframes u-border-beam')
    expect(css).toContain('--u-beam-angle: 270deg')
    expect(css).toContain('--u-beam-arc: 0')
  })

  it('glass-surface passes a nested downgrade state down to direct children', () => {
    const css = compileScss(`
      @use '../mixins' as m;

      .u-card {
        @include m.glass-surface;
      }
    `)

    expect(css).toContain('background-color: var(--u-glass-nested-bg, var(--u-bg-surface-top))')
    expect(css).toContain(
      '-webkit-backdrop-filter: var(--u-glass-nested-filter, var(--u-bg-filter))'
    )
    expect(css).toContain('backdrop-filter: var(--u-glass-nested-filter, var(--u-bg-filter))')

    // 子级继承降级状态：固定回落到页面顶层表面，不再叠同色半透明
    expect(css).toContain('.u-card > *')
    expect(css).toContain('--u-glass-nested-filter: none')
    expect(css).toContain('--u-glass-nested-bg: var(--u-bg-color-top)')

    expect(css).toContain(
      '@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))'
    )
    expect(css).toContain('@media (prefers-reduced-transparency: reduce)')
  })

  it('glass-surface skips invalid > * rule when included on a pseudo-element', () => {
    const css = compileScss(`
      @use '../mixins' as m;

      .u-contextmenu::before {
        @include m.glass-surface;
      }
    `)

    expect(css).toContain('.u-contextmenu::before')
    expect(css).not.toContain('::before > *')
  })
})

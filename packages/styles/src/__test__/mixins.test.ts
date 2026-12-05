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
          var(--u-card-beam-duration, 2.4s)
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
    expect(css).toContain(
      'animation: u-border-beam var(--u-card-beam-duration, 2.4s) linear infinite'
    )
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
  })

  it('border-beam defaults to the primary token, 1.5px ring and 2.4s loop', () => {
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
    expect(css).toContain('animation: u-border-beam 2.4s linear infinite')
  })

  it('border-beam global partial registers the angle property and keyframes once', () => {
    const css = compileScss(`
      @use '../animations/border-beam';
    `)

    expect(css).toContain('@property --u-beam-angle')
    expect(css).toContain('syntax: "<angle>"')
    expect(css).toContain('initial-value: -90deg')
    expect(css).toContain('@keyframes u-border-beam')
    expect(css).toContain('--u-beam-angle: 270deg')
  })
})

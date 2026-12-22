import { EditPen, Folder, Internet, QuestionFilled, Terminal, Tools } from '@veltra/icons/normal'
import { describe, expect, it } from 'vite-plus/test'
import { defineComponent, h } from 'vue'

import { FALLBACK_TOOL_ICON, resolveToolIcon, splitToolNameTokens } from '../../_shared/tool-icons'

describe('splitToolNameTokens', () => {
  it('按命名风格与分隔符拆出小写词元', () => {
    expect(splitToolNameTokens('askQuestion')).toEqual(['ask', 'question'])
    expect(splitToolNameTokens('HTTPFetchUrl')).toEqual(['http', 'fetch', 'url'])
    expect(splitToolNameTokens('run_bash-cmd/v2')).toEqual(['run', 'bash', 'cmd', 'v2'])
    expect(splitToolNameTokens('')).toEqual([])
  })
})

describe('resolveToolIcon', () => {
  it('按词元精确匹配内置规则，避免无词边界子串误命中', () => {
    expect(resolveToolIcon('run_bash')).toBe(Terminal)
    expect(resolveToolIcon('Terminal')).toBe(Terminal)
    expect(resolveToolIcon('fs_read')).toBe(Folder)
    expect(resolveToolIcon('read_file')).toBe(Folder)
    expect(resolveToolIcon('web_search')).toBe(Internet)
    expect(resolveToolIcon('globe-fetch')).toBe(Internet)
    expect(resolveToolIcon('edit_file')).toBe(EditPen)
    expect(resolveToolIcon('write_patch')).toBe(EditPen)
    expect(resolveToolIcon('pencil')).toBe(EditPen)
    expect(resolveToolIcon('askQuestion')).toBe(QuestionFilled)
    expect(resolveToolIcon('clarifying_question')).toBe(QuestionFilled)

    // 词边界防误命中：task 不应命中 ask，profile 不应命中 file
    expect(resolveToolIcon('create_task')).toBe(FALLBACK_TOOL_ICON)
    expect(resolveToolIcon('user_profile')).toBe(FALLBACK_TOOL_ICON)
  })

  it('未知名与空名走兜底，不得 throw', () => {
    expect(resolveToolIcon('totally-unknown-tool-xyz')).toBe(Tools)
    expect(resolveToolIcon('totally-unknown-tool-xyz')).toBe(FALLBACK_TOOL_ICON)
    expect(resolveToolIcon('')).toBe(FALLBACK_TOOL_ICON)
    expect(() => resolveToolIcon('totally-unknown-tool-xyz')).not.toThrow()
  })

  it('优先级：overrides > matcher > 内置词元规则 > 兜底', () => {
    const Override = defineComponent({ setup: () => () => h('span') })
    const Matched = defineComponent({ setup: () => () => h('em') })

    expect(resolveToolIcon('run_bash', { run_bash: Override }, () => Matched)).toBe(Override)
    expect(resolveToolIcon('run_bash', { other: Override }, () => Matched)).toBe(Matched)
    expect(
      resolveToolIcon('run_bash', { other: Override }, (name) =>
        name === 'custom' ? Matched : undefined
      )
    ).toBe(Terminal)
    expect(
      resolveToolIcon('custom', undefined, (name) => (name === 'custom' ? Matched : undefined))
    ).toBe(Matched)
  })
})

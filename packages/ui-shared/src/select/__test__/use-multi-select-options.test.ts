import { describe, expect, it } from 'vite-plus/test'
import { effectScope, nextTick, reactive } from 'vue'

import { useMultiSelectOptions } from '../use-multi-select-options'
import type { SelectOptionsProps } from '../use-select-options'

function createSource(initialProps: SelectOptionsProps) {
  const props = reactive<SelectOptionsProps>({ ...initialProps })
  const scope = effectScope()
  const api = scope.run(() => useMultiSelectOptions({ props, immediate: true }))!

  return {
    props,
    api,
    stop() {
      scope.stop()
    }
  }
}

const LOCAL_OPTIONS = [
  { label: '北京', value: 'beijing' },
  { label: '上海', value: 'shanghai' }
]

describe('useMultiSelectOptions', () => {
  it('已创建选项合并到展示列表与完整列表前列，并建立值索引', async () => {
    const ctx = createSource({ options: LOCAL_OPTIONS, creatable: true })

    try {
      expect(ctx.api.options.value).toEqual(LOCAL_OPTIONS)
      expect(ctx.api.allOptions.value).toEqual(LOCAL_OPTIONS)
      expect(ctx.api.optionsMap.value.get('beijing')).toEqual(LOCAL_OPTIONS[0])

      const created = ctx.api.resolveEnterOption('新A')
      expect(created).toEqual({ label: '新A', value: '新A' })
      expect(ctx.api.options.value).toEqual([created, ...LOCAL_OPTIONS])
      expect(ctx.api.allOptions.value).toEqual([created, ...LOCAL_OPTIONS])
      expect(ctx.api.optionsMap.value.get('新A')).toEqual(created)

      // 重复回车命中已创建项，不重复追加
      expect(ctx.api.resolveEnterOption('新A')).toBe(created)
      expect(ctx.api.allOptions.value).toHaveLength(LOCAL_OPTIONS.length + 1)
    } finally {
      ctx.stop()
    }
  })

  it('回车命中源选项时直接复用，不创建新选项；移除与清空只影响已创建项', async () => {
    const ctx = createSource({ options: LOCAL_OPTIONS, creatable: true })

    try {
      expect(ctx.api.resolveEnterOption('北京')).toEqual(LOCAL_OPTIONS[0])
      expect(ctx.api.options.value).toEqual(LOCAL_OPTIONS)

      ctx.api.resolveEnterOption('新A')
      ctx.api.resolveEnterOption('新B')
      expect(ctx.api.allOptions.value.map((o) => o.value)).toEqual([
        '新A',
        '新B',
        'beijing',
        'shanghai'
      ])

      ctx.api.removeCreatedOption('新A')
      expect(ctx.api.allOptions.value.map((o) => o.value)).toEqual(['新B', 'beijing', 'shanghai'])
      expect(ctx.api.options.value.map((o) => o.value)).toEqual(['新B', 'beijing', 'shanghai'])

      ctx.api.clearCreatedOptions()
      expect(ctx.api.options.value).toEqual(LOCAL_OPTIONS)
    } finally {
      ctx.stop()
    }
  })

  it('临时项转正按嵌套 labelKey / valueKey 写入嵌套结构', async () => {
    const nestedOptions = [{ info: { name: '北京' }, meta: { id: 'bj' } }]
    const ctx = createSource({
      options: nestedOptions,
      labelKey: 'info.name',
      valueKey: 'meta.id',
      creatable: true
    })

    try {
      await nextTick()
      const created = ctx.api.promoteTempOption({
        info: { name: '上海' },
        meta: { id: 'sh' },
        __isTemp: true
      })
      expect(created).toEqual({ info: { name: '上海' }, meta: { id: 'sh' } })
      expect(ctx.api.allOptions.value).toEqual([created, ...nestedOptions])
      expect(ctx.api.optionsMap.value.get('sh')).toEqual(created)
      expect(ctx.api.options.value[0]).toEqual(created)

      ctx.api.removeCreatedOption('sh')
      expect(ctx.api.options.value).toEqual(nestedOptions)
    } finally {
      ctx.stop()
    }
  })

  it('creatable 关闭时保持未创建状态的原始列表', () => {
    const ctx = createSource({ options: LOCAL_OPTIONS, creatable: false })

    try {
      expect(ctx.api.options.value).toEqual(LOCAL_OPTIONS)
      expect(ctx.api.optionsMap.value.get('shanghai')).toEqual(LOCAL_OPTIONS[1])
    } finally {
      ctx.stop()
    }
  })
})

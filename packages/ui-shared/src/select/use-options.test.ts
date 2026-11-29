import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { effectScope, nextTick, reactive, type EffectScope } from 'vue'

import { getOptionField, useOptions, type UseOptionsProps } from './use-options'

function setup(props: UseOptionsProps) {
  const scope = effectScope()
  const api = scope.run(() => useOptions({ props }))
  if (!api) throw new Error('useOptions 未建立')
  return { scope, ...api }
}

describe('getOptionField', () => {
  it('reads a top-level field and a dotted path', () => {
    const option = { label: '北京', meta: { name: '首都' } }
    expect(getOptionField(option, 'label')).toBe('北京')
    expect(getOptionField(option, 'meta.name')).toBe('首都')
    expect(getOptionField(option, 'meta.missing')).toBeUndefined()
  })
})

describe('useOptions', () => {
  let scope: EffectScope | undefined

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  })

  afterEach(() => {
    scope?.stop()
    scope = undefined
    vi.useRealTimers()
  })

  it('lists source options immediately and filters by label on the first query', async () => {
    const props = reactive<UseOptionsProps>({
      options: [
        { label: '北京', value: 'bj' },
        { label: '上海', value: 'sh' }
      ]
    })
    const api = setup(props)
    scope = api.scope

    expect(api.options.value.map((item) => item.value)).toEqual(['bj', 'sh'])
    expect(api.allOptions.value).toHaveLength(2)

    api.queryString.value = '上'
    await nextTick()
    expect(api.options.value.map((item) => item.value)).toEqual(['sh'])
  })

  it('matches labelTemplate and keeps a dotted labelKey', async () => {
    const props = reactive<UseOptionsProps>({
      labelKey: 'meta.name',
      labelTemplate: '{code}',
      options: [
        { meta: { name: '北京' }, code: 'BJ01', value: 'bj' },
        { meta: { name: '上海' }, code: 'SH02', value: 'sh' }
      ]
    })
    const api = setup(props)
    scope = api.scope

    api.queryString.value = 'BJ'
    await nextTick()
    expect(api.options.value.map((item) => item.value)).toEqual(['bj'])

    api.queryString.value = '上海'
    await vi.advanceTimersByTimeAsync(200)
    expect(api.options.value.map((item) => item.value)).toEqual(['sh'])
  })

  it('clears the query without waiting for debounce and ignores a stale filter', async () => {
    const props = reactive<UseOptionsProps>({
      options: [
        { label: '北京', value: 'bj' },
        { label: '上海', value: 'sh' }
      ]
    })
    const api = setup(props)
    scope = api.scope

    api.queryString.value = '北'
    await nextTick()
    api.queryString.value = '北京'
    api.queryString.value = ''
    await nextTick()
    expect(api.options.value.map((item) => item.value)).toEqual(['bj', 'sh'])

    await vi.advanceTimersByTimeAsync(200)
    expect(api.options.value.map((item) => item.value)).toEqual(['bj', 'sh'])
  })

  it('creates a temp option, promotes it, and clears created options', async () => {
    const props = reactive<UseOptionsProps>({
      creatable: true,
      options: [{ label: '北京', value: 'bj' }]
    })
    const api = setup(props)
    scope = api.scope

    api.queryString.value = '北京'
    await nextTick()
    expect(api.options.value.some((item) => item.__isTemp)).toBe(false)

    api.queryString.value = '上海'
    await vi.advanceTimersByTimeAsync(200)
    expect(api.options.value[0]).toMatchObject({ label: '上海', value: '上海', __isTemp: true })

    api.temOptionsToCreatedOptions()
    expect(api.options.value.some((item) => item.__isTemp)).toBe(false)
    expect(api.allOptions.value).toEqual([
      { label: '上海', value: '上海', __isTemp: false },
      { label: '北京', value: 'bj' }
    ])

    await nextTick()
    expect(api.options.value).toEqual([{ label: '上海', value: '上海', __isTemp: false }])

    api.clearCreatedOptions()
    api.queryString.value = ''
    await nextTick()
    expect(api.allOptions.value).toEqual([{ label: '北京', value: 'bj' }])
    expect(api.options.value).toEqual([{ label: '北京', value: 'bj' }])
  })

  it('loads remote options and drops a stale response', async () => {
    const pending = new Map<string, (rows: Record<string, any>[]) => void>()
    const props = reactive<UseOptionsProps>({
      options: (qs) =>
        new Promise((resolve) => {
          pending.set(qs, resolve)
        })
    })
    const api = setup(props)
    scope = api.scope

    expect(api.loading.value).toBe(true)
    pending.get('')!([{ label: '全部', value: 'all' }])
    await nextTick()
    expect(api.loading.value).toBe(false)
    expect(api.options.value).toEqual([{ label: '全部', value: 'all' }])

    api.queryString.value = '北'
    await nextTick()
    await vi.advanceTimersByTimeAsync(200)
    expect(api.loading.value).toBe(true)

    api.queryString.value = '北京'
    await nextTick()
    pending.get('北')!([{ label: '过期', value: 'stale' }])
    await nextTick()
    expect(api.options.value).toEqual([{ label: '全部', value: 'all' }])
    expect(api.loading.value).toBe(true)

    pending.get('北京')!([{ label: '北京', value: 'bj' }])
    await nextTick()
    expect(api.loading.value).toBe(false)
    expect(api.options.value).toEqual([{ label: '北京', value: 'bj' }])
    expect(api.allOptions.value).toEqual([{ label: '北京', value: 'bj' }])
  })

  it('replaces remote options from an async loader', async () => {
    const props = reactive<UseOptionsProps>({
      options: async (qs) => [{ label: qs || '全部', value: qs || 'all' }]
    })
    const api = setup(props)
    scope = api.scope

    await nextTick()
    expect(api.options.value).toEqual([{ label: '全部', value: 'all' }])

    api.queryString.value = '北'
    await nextTick()
    await vi.advanceTimersByTimeAsync(200)
    expect(api.options.value).toEqual([{ label: '北', value: '北' }])
    expect(api.loading.value).toBe(false)
  })
})

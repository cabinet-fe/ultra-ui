import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { effectScope, nextTick, reactive } from 'vue'

import { useSelectOptions, type SelectOptionsProps } from '../use-select-options'

function createSource(initialProps: SelectOptionsProps, immediate: boolean) {
  const props = reactive<SelectOptionsProps>({ ...initialProps })
  const scope = effectScope()
  const api = scope.run(() => useSelectOptions({ props, immediate }))!

  async function setQuery(qs: string) {
    api.queryString.value = qs
    await nextTick()
  }

  async function advance(ms: number) {
    await vi.advanceTimersByTimeAsync(ms)
    await nextTick()
  }

  return {
    props,
    api,
    setQuery,
    advance,
    async settleQuery(qs: string) {
      await setQuery(qs)
      await advance(200)
    },
    async flush() {
      await vi.advanceTimersByTimeAsync(0)
      await nextTick()
    },
    stop() {
      scope.stop()
    }
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

const LOCAL_OPTIONS = [
  { label: '北京', value: 'beijing' },
  { label: '上海', value: 'shanghai' },
  { label: '广州', value: 'guangzhou' }
]

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('useSelectOptions 本地过滤与防抖', () => {
  it('immediate=false：纯 trailing，输入后 200ms 才过滤，连续输入只执行最后一次', async () => {
    const ctx = createSource({ options: LOCAL_OPTIONS }, false)

    try {
      // 挂载时无查询词，同步展示完整列表
      expect(ctx.api.options.value).toEqual(LOCAL_OPTIONS)

      await ctx.setQuery('北')
      expect(ctx.api.options.value).toEqual(LOCAL_OPTIONS)

      await ctx.advance(100)
      await ctx.setQuery('上')
      expect(ctx.api.options.value).toEqual(LOCAL_OPTIONS)

      await ctx.advance(199)
      expect(ctx.api.options.value).toEqual(LOCAL_OPTIONS)

      await ctx.advance(1)
      expect(ctx.api.options.value).toEqual([{ label: '上海', value: 'shanghai' }])
    } finally {
      ctx.stop()
    }
  })

  it('immediate=true：首次输入立即过滤，连续输入尾触发最后查询，窗口结束后再次输入重新领先', async () => {
    const ctx = createSource({ options: LOCAL_OPTIONS }, true)

    try {
      await ctx.setQuery('北')
      // leading：无需等定时器即可过滤
      expect(ctx.api.options.value).toEqual([{ label: '北京', value: 'beijing' }])

      await ctx.setQuery('上')
      await ctx.setQuery('广')
      // 窗口内连续输入不触发，保留上一次结果
      expect(ctx.api.options.value).toEqual([{ label: '北京', value: 'beijing' }])

      await ctx.advance(199)
      expect(ctx.api.options.value).toEqual([{ label: '北京', value: 'beijing' }])

      await ctx.advance(1)
      expect(ctx.api.options.value).toEqual([{ label: '广州', value: 'guangzhou' }])

      // 防抖窗口已结束，下一次输入重新立即执行
      await ctx.setQuery('上')
      expect(ctx.api.options.value).toEqual([{ label: '上海', value: 'shanghai' }])
    } finally {
      ctx.stop()
    }
  })

  it('清空查询同步生效，晚到的防抖回调以当前 queryString 为准', async () => {
    const ctx = createSource({ options: LOCAL_OPTIONS }, false)

    try {
      await ctx.settleQuery('北')
      expect(ctx.api.options.value).toEqual([{ label: '北京', value: 'beijing' }])

      // 新一轮查询的防抖尚未到点就清空查询
      await ctx.setQuery('上')
      await ctx.advance(50)
      await ctx.setQuery('')
      expect(ctx.api.options.value).toEqual(LOCAL_OPTIONS)

      // 旧查询的防抖回调晚到：不得覆盖清空后的完整列表
      await ctx.advance(200)
      expect(ctx.api.options.value).toEqual(LOCAL_OPTIONS)
    } finally {
      ctx.stop()
    }
  })

  it('清空查询并替换 options 后，晚到的防抖回调不会用旧数据覆盖新列表', async () => {
    const nextOptions = [{ label: '深圳', value: 'shenzhen' }]
    const ctx = createSource({ options: LOCAL_OPTIONS }, false)

    try {
      await ctx.setQuery('北')
      await ctx.advance(50)
      await ctx.setQuery('')
      ctx.props.options = nextOptions
      await nextTick()
      expect(ctx.api.options.value).toEqual(nextOptions)

      await ctx.advance(200)
      expect(ctx.api.options.value).toEqual(nextOptions)
    } finally {
      ctx.stop()
    }
  })

  it('immediate=true：清空查询同样同步生效且不被待触发的尾回调覆盖', async () => {
    const ctx = createSource({ options: LOCAL_OPTIONS }, true)

    try {
      await ctx.setQuery('北')
      await ctx.setQuery('上')
      expect(ctx.api.options.value).toEqual([{ label: '北京', value: 'beijing' }])

      await ctx.setQuery('')
      expect(ctx.api.options.value).toEqual(LOCAL_OPTIONS)

      await ctx.advance(200)
      expect(ctx.api.options.value).toEqual(LOCAL_OPTIONS)
    } finally {
      ctx.stop()
    }
  })

  it('labelTemplate 渲染结果参与过滤，模板字段缺失的选项不回退模板匹配', async () => {
    const ctx = createSource(
      {
        options: [
          { label: '启用', code: 'ENABLED', value: 'enabled' },
          { label: '禁用', value: 'disabled' }
        ],
        labelTemplate: '{label}（{code}）'
      },
      false
    )

    try {
      await ctx.settleQuery('ENABLED')
      expect(ctx.api.options.value.map((o) => o.value)).toEqual(['enabled'])

      await ctx.settleQuery('禁用')
      expect(ctx.api.options.value.map((o) => o.value)).toEqual(['disabled'])

      // 「禁用」缺 code 字段，模板渲染为 undefined，不产生「禁用（）」这种匹配
      await ctx.settleQuery('禁用（')
      expect(ctx.api.options.value).toEqual([])
    } finally {
      ctx.stop()
    }
  })

  it('嵌套 labelKey / valueKey 按链式路径过滤', async () => {
    const nestedOptions = [
      { info: { name: '北京' }, meta: { id: 'bj' } },
      { info: { name: '上海' }, meta: { id: 'sh' } }
    ]
    const ctx = createSource(
      { options: nestedOptions, labelKey: 'info.name', valueKey: 'meta.id' },
      true
    )

    try {
      expect(ctx.api.options.value).toEqual(nestedOptions)
      expect(ctx.api.allOptions.value).toEqual(nestedOptions)

      await ctx.settleQuery('上')
      expect(ctx.api.options.value).toEqual([nestedOptions[1]])
    } finally {
      ctx.stop()
    }
  })

  it('嵌套 labelKey / valueKey：创建临时项按嵌套字段路径构造', async () => {
    const nestedOptions = [{ info: { name: '北京' }, meta: { id: 'bj' } }]
    const ctx = createSource(
      { options: nestedOptions, labelKey: 'info.name', valueKey: 'meta.id', creatable: true },
      true
    )

    try {
      await ctx.settleQuery('深圳')
      expect(ctx.api.options.value).toEqual([
        { info: { name: '深圳' }, meta: { id: '深圳' }, __isTemp: true }
      ])

      ctx.api.temOptionsToCreatedOptions()
      expect(ctx.api.allOptions.value).toEqual([
        { info: { name: '深圳' }, meta: { id: '深圳' }, __isTemp: false },
        ...nestedOptions
      ])
    } finally {
      ctx.stop()
    }
  })

  it('options 从数组切换为远程函数、再切回数组时重新触发查询', async () => {
    const calls: string[] = []
    const ctx = createSource({ options: LOCAL_OPTIONS }, false)

    try {
      ctx.props.options = (qs: string) => {
        calls.push(qs)
        return [{ label: '远程A', value: 'a' }]
      }
      await nextTick()
      expect(calls).toEqual([])
      await ctx.advance(200)
      expect(calls).toEqual([''])
      expect(ctx.api.options.value).toEqual([{ label: '远程A', value: 'a' }])

      ctx.props.options = [{ label: '本地', value: 'local' }]
      await nextTick()
      // 当前查询词为空：数组数据源同步回到源列表，不再发远程请求
      expect(ctx.api.options.value).toEqual([{ label: '本地', value: 'local' }])
      await ctx.advance(200)
      expect(calls).toEqual([''])
    } finally {
      ctx.stop()
    }
  })
})

describe('useSelectOptions 临时项与已创建项', () => {
  const sourceOptions = [{ label: '北京', value: 'beijing' }]

  it('creatable：查询无精确匹配时置顶生成临时项，精确匹配已有标签时不生成', async () => {
    const ctx = createSource({ options: sourceOptions, creatable: true }, false)

    try {
      await ctx.settleQuery('新A')
      expect(ctx.api.options.value).toEqual([{ label: '新A', value: '新A', __isTemp: true }])
      expect(ctx.api.allOptions.value).toEqual(sourceOptions)

      await ctx.settleQuery('北京')
      expect(ctx.api.options.value).toEqual(sourceOptions)
      expect(ctx.api.options.value.some((o) => o.__isTemp)).toBe(false)

      // 空白查询不创建临时项
      await ctx.settleQuery('   ')
      expect(ctx.api.options.value.some((o) => o.__isTemp)).toBe(false)
    } finally {
      ctx.stop()
    }
  })

  it('临时项转正后参与过滤并可连续创建；精确匹配已创建项时不重复生成临时项', async () => {
    const ctx = createSource({ options: sourceOptions, creatable: true }, false)

    try {
      await ctx.settleQuery('新A')
      expect(ctx.api.options.value[0]).toMatchObject({ label: '新A', __isTemp: true })

      ctx.api.temOptionsToCreatedOptions()
      // 转正立即清掉临时项并回到完整列表
      expect(ctx.api.options.value).toEqual([
        { label: '新A', value: '新A', __isTemp: false },
        ...sourceOptions
      ])
      expect(ctx.api.allOptions.value).toEqual([
        { label: '新A', value: '新A', __isTemp: false },
        ...sourceOptions
      ])

      // createdOptions 变化重跑 watch：当前查询词过滤出已创建项（非临时）
      await ctx.advance(200)
      expect(ctx.api.options.value).toEqual([{ label: '新A', value: '新A', __isTemp: false }])

      await ctx.settleQuery('新B')
      expect(ctx.api.options.value).toEqual([{ label: '新B', value: '新B', __isTemp: true }])

      ctx.api.temOptionsToCreatedOptions()
      await ctx.advance(200)
      expect(ctx.api.allOptions.value.map((o) => o.label)).toEqual(['新A', '新B', '北京'])
      expect(ctx.api.allOptions.value.every((o) => !o.__isTemp)).toBe(true)
      expect(ctx.api.options.value.map((o) => o.label)).toEqual(['新B'])

      // 已创建项精确匹配：不再生成临时项
      await ctx.settleQuery('新A')
      expect(ctx.api.options.value).toEqual([{ label: '新A', value: '新A', __isTemp: false }])
    } finally {
      ctx.stop()
    }
  })

  it('clearCreatedOptions 清空已创建项并同步回源列表', async () => {
    const ctx = createSource({ options: sourceOptions, creatable: true }, false)

    try {
      await ctx.settleQuery('新A')
      ctx.api.temOptionsToCreatedOptions()
      await ctx.advance(200)
      await ctx.settleQuery('新B')
      ctx.api.temOptionsToCreatedOptions()
      await ctx.advance(200)
      expect(ctx.api.allOptions.value.map((o) => o.label)).toEqual(['新A', '新B', '北京'])

      await ctx.setQuery('')
      expect(ctx.api.options.value.map((o) => o.label)).toEqual(['新A', '新B', '北京'])

      ctx.api.clearCreatedOptions()
      await nextTick()
      expect(ctx.api.allOptions.value).toEqual(sourceOptions)
      expect(ctx.api.options.value).toEqual(sourceOptions)
    } finally {
      ctx.stop()
    }
  })

  it('creatable=false 时不生成临时项也不转正', async () => {
    const ctx = createSource({ options: sourceOptions, creatable: false }, false)

    try {
      await ctx.settleQuery('新A')
      expect(ctx.api.options.value).toEqual([])
      ctx.api.temOptionsToCreatedOptions()
      expect(ctx.api.allOptions.value).toEqual(sourceOptions)
      expect(ctx.api.options.value).toEqual([])
    } finally {
      ctx.stop()
    }
  })
})

describe('useSelectOptions 远程请求', () => {
  it('immediate=true：挂载时首次空查询立即发起，窗口内输入合并为尾触发', async () => {
    const calls: string[] = []
    const pending: ReturnType<typeof deferred<Record<string, any>[]>>[] = []
    const ctx = createSource(
      {
        options: (qs: string) => {
          calls.push(qs)
          const d = deferred<Record<string, any>[]>()
          pending.push(d)
          return d.promise
        }
      },
      true
    )

    try {
      // immediate=true + watch immediate：挂载即同步发起首次空查询
      expect(calls).toEqual([''])
      expect(ctx.api.loading.value).toBe(true)

      pending[0]!.resolve([{ label: '北京', value: 'beijing' }])
      await ctx.flush()
      expect(ctx.api.loading.value).toBe(false)
      expect(ctx.api.options.value).toEqual([{ label: '北京', value: 'beijing' }])

      // 首次请求的防抖窗口内输入：不立即发起，窗口结束后以最后参数补发
      await ctx.setQuery('上海')
      expect(calls).toEqual([''])
      await ctx.advance(200)
      expect(calls).toEqual(['', '上海'])
      expect(ctx.api.loading.value).toBe(true)

      pending[1]!.resolve([{ label: '上海', value: 'shanghai' }])
      await ctx.flush()
      expect(ctx.api.options.value).toEqual([{ label: '上海', value: 'shanghai' }])
      expect(ctx.api.loading.value).toBe(false)

      // 窗口结束后的下一次输入重新领先触发
      await ctx.setQuery('北京')
      expect(calls).toEqual(['', '上海', '北京'])
    } finally {
      ctx.stop()
    }
  })

  it('immediate=false：首次空查询延迟 200ms，连续输入只发起最后一次', async () => {
    const calls: string[] = []
    const pending: ReturnType<typeof deferred<Record<string, any>[]>>[] = []
    const ctx = createSource(
      {
        options: (qs: string) => {
          calls.push(qs)
          const d = deferred<Record<string, any>[]>()
          pending.push(d)
          return d.promise
        }
      },
      false
    )

    try {
      expect(calls).toEqual([])
      expect(ctx.api.loading.value).toBe(false)

      await ctx.advance(199)
      expect(calls).toEqual([])
      await ctx.advance(1)
      expect(calls).toEqual([''])
      expect(ctx.api.loading.value).toBe(true)

      pending[0]!.resolve([{ label: '北京', value: 'beijing' }])
      await ctx.flush()
      expect(ctx.api.options.value).toEqual([{ label: '北京', value: 'beijing' }])
      expect(ctx.api.loading.value).toBe(false)

      await ctx.setQuery('上')
      await ctx.advance(100)
      await ctx.setQuery('海')
      await ctx.advance(100)
      expect(calls).toEqual([''])
      await ctx.advance(100)
      expect(calls).toEqual(['', '海'])
      expect(ctx.api.loading.value).toBe(true)

      pending[1]!.resolve([{ label: '上海', value: 'shanghai' }])
      await ctx.flush()
      expect(ctx.api.options.value).toEqual([{ label: '上海', value: 'shanghai' }])
      expect(ctx.api.loading.value).toBe(false)
    } finally {
      ctx.stop()
    }
  })

  it('乱序与过期查询响应被丢弃，loading 只在最新请求收尾', async () => {
    const calls: string[] = []
    const pending: ReturnType<typeof deferred<Record<string, any>[]>>[] = []
    const ctx = createSource(
      {
        options: (qs: string) => {
          calls.push(qs)
          const d = deferred<Record<string, any>[]>()
          pending.push(d)
          return d.promise
        }
      },
      false
    )

    try {
      await ctx.advance(200)
      expect(calls).toEqual([''])
      await ctx.settleQuery('北')
      expect(calls).toEqual(['', '北'])

      // 旧查询先返回：已有更新的请求，丢弃且不结束 loading
      pending[0]!.resolve([{ label: '旧数据', value: 'old' }])
      await ctx.flush()
      expect(ctx.api.options.value).toEqual([])
      expect(ctx.api.loading.value).toBe(true)

      // 最新查询返回：生效并结束 loading
      pending[1]!.resolve([{ label: '北京', value: 'beijing' }])
      await ctx.flush()
      expect(ctx.api.options.value).toEqual([{ label: '北京', value: 'beijing' }])
      expect(ctx.api.loading.value).toBe(false)

      // 新请求已发起但新查询词尚未触发请求时，旧响应因查询词不一致被丢弃
      await ctx.settleQuery('上')
      expect(calls).toEqual(['', '北', '上'])
      await ctx.setQuery('广')
      pending[2]!.resolve([{ label: '上海', value: 'shanghai' }])
      await ctx.flush()
      expect(ctx.api.options.value).toEqual([{ label: '北京', value: 'beijing' }])
      // 没有更新的请求在跑：旧响应收尾 loading
      expect(ctx.api.loading.value).toBe(false)

      await ctx.advance(200)
      expect(calls).toEqual(['', '北', '上', '广'])
      pending[3]!.resolve([{ label: '广州', value: 'guangzhou' }])
      await ctx.flush()
      expect(ctx.api.options.value).toEqual([{ label: '广州', value: 'guangzhou' }])
      expect(ctx.api.loading.value).toBe(false)
    } finally {
      ctx.stop()
    }
  })

  it('新查询先返回时旧响应滞留不覆盖结果也不干扰 loading', async () => {
    const pending: ReturnType<typeof deferred<Record<string, any>[]>>[] = []
    const ctx = createSource(
      {
        options: () => {
          const d = deferred<Record<string, any>[]>()
          pending.push(d)
          return d.promise
        }
      },
      false
    )

    try {
      await ctx.advance(200)
      await ctx.settleQuery('北')
      expect(pending).toHaveLength(2)

      pending[1]!.resolve([{ label: '北京', value: 'beijing' }])
      await ctx.flush()
      expect(ctx.api.options.value).toEqual([{ label: '北京', value: 'beijing' }])
      expect(ctx.api.loading.value).toBe(false)

      pending[0]!.resolve([{ label: '旧数据', value: 'old' }])
      await ctx.flush()
      expect(ctx.api.options.value).toEqual([{ label: '北京', value: 'beijing' }])
      expect(ctx.api.loading.value).toBe(false)
    } finally {
      ctx.stop()
    }
  })

  it('作用域销毁后挂起的请求完成不抛错，新实例状态独立', async () => {
    const pending: ReturnType<typeof deferred<Record<string, any>[]>>[] = []
    const ctx = createSource(
      {
        options: () => {
          const d = deferred<Record<string, any>[]>()
          pending.push(d)
          return d.promise
        }
      },
      false
    )

    try {
      await ctx.advance(200)
      expect(pending).toHaveLength(1)

      ctx.stop()
      pending[0]!.resolve([{ label: '旧实例', value: 'old' }])
      await ctx.flush()

      const next = createSource({ options: LOCAL_OPTIONS }, false)
      try {
        expect(next.api.options.value).toEqual(LOCAL_OPTIONS)
        expect(next.api.loading.value).toBe(false)

        // 新实例的防抖计时器与旧实例互不影响
        await next.settleQuery('北')
        expect(next.api.options.value).toEqual([{ label: '北京', value: 'beijing' }])
      } finally {
        next.stop()
      }
    } finally {
      ctx.stop()
    }
  })

  it('远程模式 creatable：无精确匹配时置顶临时项，精确匹配或空白查询时不生成', async () => {
    const remote = vi.fn(async (qs: string) => {
      if (qs === '北京') return [{ label: '北京', value: 'beijing' }]
      if (qs === '北') return [{ label: '北京', value: 'beijing' }]
      return []
    })
    const ctx = createSource({ options: remote, creatable: true }, false)

    try {
      await ctx.settleQuery('北')
      expect(ctx.api.options.value).toEqual([
        { label: '北', value: '北', __isTemp: true },
        { label: '北京', value: 'beijing' }
      ])
      expect(ctx.api.allOptions.value).toEqual([{ label: '北京', value: 'beijing' }])

      await ctx.settleQuery('北京')
      expect(ctx.api.options.value).toEqual([{ label: '北京', value: 'beijing' }])
      expect(ctx.api.options.value.some((o) => o.__isTemp)).toBe(false)

      await ctx.settleQuery('   ')
      expect(ctx.api.options.value).toEqual([])
    } finally {
      ctx.stop()
    }
  })

  it('远程模式 creatable：临时项转正后保留在 allOptions，去重且不触发额外远程请求', async () => {
    const calls: string[] = []
    const remote = vi.fn(async (qs: string) => {
      calls.push(qs)
      if (qs === '上海') return [{ label: '上海', value: 'shanghai' }]
      if (qs === '同步新A') return [{ label: '新A（服务端）', value: '新A' }]
      return [{ label: '北京', value: 'beijing' }]
    })
    const ctx = createSource({ options: remote, creatable: true }, false)

    try {
      await ctx.settleQuery('新A')
      expect(calls).toEqual(['新A'])
      expect(ctx.api.options.value[0]).toEqual({ label: '新A', value: '新A', __isTemp: true })

      ctx.api.temOptionsToCreatedOptions()
      await nextTick()
      // 转正后立即清掉临时项，保留在 allOptions 中
      expect(ctx.api.options.value).toEqual([{ label: '北京', value: 'beijing' }])
      expect(ctx.api.allOptions.value).toEqual([
        { label: '新A', value: '新A', __isTemp: false },
        { label: '北京', value: 'beijing' }
      ])

      // createdOptions 变化不触发多余远程请求
      await ctx.advance(200)
      expect(calls).toEqual(['新A'])

      // 后续远程查询返回新列表时，已创建项仍保留在 allOptions 中用于标签回显
      await ctx.settleQuery('上海')
      expect(ctx.api.options.value).toEqual([{ label: '上海', value: 'shanghai' }])
      expect(ctx.api.allOptions.value).toEqual([
        { label: '新A', value: '新A', __isTemp: false },
        { label: '上海', value: 'shanghai' }
      ])

      // 远程返回同 value 选项时去重，不出现重复项
      await ctx.settleQuery('同步新A')
      expect(ctx.api.allOptions.value).toEqual([{ label: '新A（服务端）', value: '新A' }])

      // clearCreatedOptions 清除已创建项且不发额外请求
      await ctx.settleQuery('')
      expect(ctx.api.allOptions.value).toEqual([
        { label: '新A', value: '新A', __isTemp: false },
        { label: '北京', value: 'beijing' }
      ])
      const callCountBeforeClear = calls.length
      ctx.api.clearCreatedOptions()
      await ctx.advance(200)
      expect(calls).toHaveLength(callCountBeforeClear)
      expect(ctx.api.allOptions.value).toEqual([{ label: '北京', value: 'beijing' }])
    } finally {
      ctx.stop()
    }
  })

  it('远程模式 creatable=false 不生成临时项，嵌套字段转正正确去重', async () => {
    const disabledCtx = createSource(
      { options: async () => [{ label: '北京', value: 'beijing' }], creatable: false },
      false
    )
    try {
      await disabledCtx.settleQuery('新A')
      expect(disabledCtx.api.options.value).toEqual([{ label: '北京', value: 'beijing' }])
    } finally {
      disabledCtx.stop()
    }

    const nestedCtx = createSource(
      {
        options: async () => [{ info: { name: '北京' }, meta: { id: 'bj' } }],
        labelKey: 'info.name',
        valueKey: 'meta.id',
        creatable: true
      },
      false
    )
    try {
      await nestedCtx.settleQuery('深圳')
      expect(nestedCtx.api.options.value[0]).toEqual({
        info: { name: '深圳' },
        meta: { id: '深圳' },
        __isTemp: true
      })

      nestedCtx.api.temOptionsToCreatedOptions()
      expect(nestedCtx.api.allOptions.value).toEqual([
        { info: { name: '深圳' }, meta: { id: '深圳' }, __isTemp: false },
        { info: { name: '北京' }, meta: { id: 'bj' } }
      ])

      // 再次查询同名并转正不产生重复已创建项
      await nestedCtx.settleQuery('深圳')
      nestedCtx.api.temOptionsToCreatedOptions()
      expect(nestedCtx.api.allOptions.value).toHaveLength(2)
    } finally {
      nestedCtx.stop()
    }
  })

  it('远程模式切换查询词时立即清空旧临时项，远程切本地时在途响应不污染 tempOptions 且复位 loading', async () => {
    const pending: ReturnType<typeof deferred<Record<string, any>[]>>[] = []
    const ctx = createSource(
      {
        options: () => {
          const d = deferred<Record<string, any>[]>()
          pending.push(d)
          return d.promise
        },
        creatable: true
      },
      false
    )

    try {
      await ctx.settleQuery('新A')
      pending[0]!.resolve([{ label: '北京', value: 'beijing' }])
      await ctx.flush()
      expect(ctx.api.options.value[0]).toEqual({ label: '新A', value: '新A', __isTemp: true })

      // 切换查询词后在防抖/请求等待期不滞留旧临时项
      await ctx.setQuery('新B')
      expect(ctx.api.options.value.some((o) => o.__isTemp)).toBe(false)

      // 发起远程请求后立刻切换为本地数据源（同名精确匹配）
      await ctx.advance(200)
      expect(ctx.api.loading.value).toBe(true)

      ctx.props.options = [{ label: '新B', value: 'xinb' }]
      await nextTick()
      expect(ctx.api.loading.value).toBe(false)

      // 晚到的远程响应被丢弃，不覆盖本地模式的 tempOptions
      pending[1]!.resolve([{ label: '北京', value: 'beijing' }])
      await ctx.flush()
      await ctx.advance(200)
      expect(ctx.api.options.value).toEqual([{ label: '新B', value: 'xinb' }])
      expect(ctx.api.options.value.some((o) => o.__isTemp)).toBe(false)
      expect(ctx.api.loading.value).toBe(false)
    } finally {
      ctx.stop()
    }
  })
})

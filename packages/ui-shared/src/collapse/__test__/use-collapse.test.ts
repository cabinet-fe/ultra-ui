import { describe, expect, it } from 'vite-plus/test'
import { ref } from 'vue'

import { useCollapse, type CollapseModelValue } from '../use-collapse'

function setup(
  initial: CollapseModelValue | undefined,
  options: { accordion?: boolean; defaultCollapseAll?: boolean } = {}
) {
  const model = ref<CollapseModelValue | undefined>(initial)
  // 记录 change 回调执行那一刻读到的 modelValue，用于验证写值先于回调
  const changes: Array<CollapseModelValue | undefined> = []

  const api = useCollapse({
    accordion: () => options.accordion === true,
    defaultCollapseAll: () => options.defaultCollapseAll as boolean,
    modelValue: model,
    onChange: () => changes.push(model.value)
  })

  return { model, changes, ...api }
}

describe('useCollapse', () => {
  it('空数组初值视为没有有效初值，默认展开；defaultCollapseAll 为真时不展开', () => {
    const empty = setup([])
    empty.register('a')
    expect(empty.model.value).toEqual(['a'])
    expect(empty.activeValues.value).toEqual(['a'])

    const collapsed = setup([], { defaultCollapseAll: true })
    collapsed.register('a')
    expect(collapsed.model.value).toEqual([])
    expect(collapsed.activeValues.value).toEqual([])
  })

  it('初值有效时保留外部值，不再自动展开', () => {
    const single = setup('a')
    single.register('b')
    expect(single.model.value).toBe('a')
    expect(single.activeValues.value).toEqual(['a'])

    const list = setup(['b'])
    list.register('a')
    expect(list.model.value).toEqual(['b'])
    expect(list.activeValues.value).toEqual(['b'])
  })

  it('defaultCollapseAll 保留真值语义', () => {
    const falsy = setup(undefined, { defaultCollapseAll: '' as unknown as boolean })
    falsy.register('a')
    expect(falsy.model.value).toEqual(['a'])

    const truthy = setup(undefined, { defaultCollapseAll: 'true' as unknown as boolean })
    truthy.register('a')
    expect(truthy.model.value).toBeUndefined()
  })

  it('未给初值时注册的子项依次自动展开', () => {
    const ctx = setup(undefined)
    ctx.register('a')
    ctx.register('b')
    expect(ctx.model.value).toEqual(['a', 'b'])
    expect(ctx.activeValues.value).toEqual(['a', 'b'])
  })

  it('重复注册不重复展开，注销后重新注册不会重复追加', () => {
    const ctx = setup(undefined)
    ctx.register('a')
    ctx.register('a')
    expect(ctx.model.value).toEqual(['a'])

    ctx.register('b')
    expect(ctx.model.value).toEqual(['a', 'b'])

    ctx.unregister('a')
    // 注销只影响注册表，不改动当前展开值
    expect(ctx.model.value).toEqual(['a', 'b'])

    ctx.register('a')
    expect(ctx.model.value).toEqual(['a', 'b'])

    // 注销后新注册的子项照常追加
    ctx.unregister('c')
    ctx.register('c')
    expect(ctx.model.value).toEqual(['a', 'b', 'c'])
  })

  it('modelValue 回传延迟（defineModel 写值只 emit）时，连续注册的子项仍依次累积', () => {
    const prop = ref<CollapseModelValue | undefined>([])
    const emitted: CollapseModelValue[] = []
    const api = useCollapse({
      accordion: () => false,
      defaultCollapseAll: () => false,
      modelValue: {
        get value() {
          return prop.value
        },
        set value(next) {
          emitted.push(next as CollapseModelValue)
        }
      },
      onChange: () => {}
    })

    api.register('a')
    api.register('b')
    expect(emitted).toEqual([['a'], ['a', 'b']])
    expect(api.activeValues.value).toEqual(['a', 'b'])
  })

  it('手风琴模式只自动展开首个注册的子项', () => {
    const ctx = setup(undefined, { accordion: true })
    ctx.register('a')
    ctx.register('b')
    expect(ctx.model.value).toBe('a')
    expect(ctx.activeValues.value).toEqual(['a'])
  })

  it('手风琴切换：点其它项切过去，点当前项折叠为空数组', () => {
    const ctx = setup('a', { accordion: true })

    ctx.toggle('b')
    expect(ctx.model.value).toBe('b')
    expect(ctx.changes).toEqual(['b'])

    ctx.toggle('b')
    expect(ctx.model.value).toEqual([])
    expect(ctx.activeValues.value).toEqual([])
    expect(ctx.changes).toEqual(['b', []])
  })

  it('普通模式切换收集与移除值，且先写 modelValue 再触发 change', () => {
    const ctx = setup(undefined)

    ctx.toggle('a')
    expect(ctx.model.value).toEqual(['a'])
    expect(ctx.changes).toEqual([['a']])

    ctx.toggle('b')
    expect(ctx.model.value).toEqual(['a', 'b'])

    ctx.toggle('a')
    expect(ctx.model.value).toEqual(['b'])
    expect(ctx.changes).toEqual([['a'], ['a', 'b'], ['b']])
  })

  it('兼容单值初值的普通模式切换', () => {
    const ctx = setup('a')
    ctx.toggle('b')
    expect(ctx.model.value).toEqual(['a', 'b'])
    expect(ctx.activeValues.value).toEqual(['a', 'b'])
  })

  it('折叠到空值：最后一个展开项收起后 modelValue 为空数组', () => {
    const ctx = setup(['a'])

    ctx.toggle('a')
    expect(ctx.model.value).toEqual([])
    expect(ctx.activeValues.value).toEqual([])
    expect(ctx.changes).toEqual([[]])
  })
})

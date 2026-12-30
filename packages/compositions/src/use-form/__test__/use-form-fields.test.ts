import { describe, expect, it, vi } from 'vite-plus/test'
import { effectScope, h, nextTick, reactive } from 'vue'

import { forkUnmountedVNode, useFormFields } from '..'

describe('useFormFields', () => {
  it('reset 清理快照外新增的键（含嵌套对象）', () => {
    const model = reactive<Record<string, any>>({ user: { name: 'a' } })
    const scope = effectScope()
    const { reset } = scope.run(() => useFormFields({ props: { model } }))!

    model.extra = 'added'
    model.user.name = 'b'
    model.user.age = 18

    reset()

    expect('extra' in model).toBe(false)
    expect(model.user).toEqual({ name: 'a' })
    expect('age' in model.user).toBe(false)
    scope.stop()
  })

  it('reset 正确恢复 Date 字段', () => {
    const d1 = new Date('2026-01-01T00:00:00.000Z')
    const d2 = new Date('2026-12-30T00:00:00.000Z')
    const model = reactive<Record<string, any>>({ createdAt: d1 })
    const scope = effectScope()
    const { reset } = scope.run(() => useFormFields({ props: { model } }))!

    model.createdAt = d2
    reset()

    expect(model.createdAt).toBeInstanceOf(Date)
    expect(model.createdAt.toISOString()).toBe('2026-01-01T00:00:00.000Z')
    expect(model.createdAt).not.toBe(d1)
    scope.stop()
  })

  it('reset 恢复被置空的嵌套对象时不污染初始快照', () => {
    const model = reactive<Record<string, any>>({ user: { name: 'orig' } })
    const scope = effectScope()
    const { reset } = scope.run(() => useFormFields({ props: { model } }))!

    model.user = undefined
    reset()
    expect(model.user).toEqual({ name: 'orig' })

    model.user.name = 'mutated'
    reset()
    expect(model.user).toEqual({ name: 'orig' })
    scope.stop()
  })

  it('同名 field 交替卸载不误删新项，且重复 field 各自参与校验与清除', async () => {
    const model = reactive<Record<string, any>>({ name: '' })
    const scope = effectScope()
    const { registerField, unregisterField, validate, clearValidate } = scope.run(() =>
      useFormFields({ props: { model } })
    )!

    const clear1 = vi.fn()
    const clear2 = vi.fn()
    const item1 = { validate: vi.fn(async () => true), clearValidate: clear1 }
    const item2 = { validate: vi.fn(async () => false), clearValidate: clear2 }

    registerField('name', item1)
    registerField('name', item2)

    expect(await validate(['name'])).toBe(false)
    expect(item1.validate).toHaveBeenCalledTimes(1)
    expect(item2.validate).toHaveBeenCalledTimes(1)

    clearValidate()
    expect(clear1).toHaveBeenCalledTimes(1)
    expect(clear2).toHaveBeenCalledTimes(1)

    // 旧项卸载只移除自身，不影响 item2
    unregisterField('name', item1)
    expect(await validate()).toBe(false)
    expect(item2.validate).toHaveBeenCalledTimes(2)

    scope.stop()
  })

  it('reset 仅在当前微任务抑制自动校验，nextTick 后恢复', async () => {
    const model = reactive<Record<string, any>>({ name: 'init' })
    const scope = effectScope()
    const { reset, shouldValidate } = scope.run(() => useFormFields({ props: { model } }))!

    expect(shouldValidate()).toBe(true)
    reset()
    expect(shouldValidate()).toBe(false)
    await nextTick()
    expect(shouldValidate()).toBe(true)

    scope.stop()
  })
})

describe('forkUnmountedVNode', () => {
  it('清空挂载态与模板 ref，避免预览副本劫持编辑控件 ref', () => {
    const vnode = h('div', { id: 'a' })
    vnode.ref = { i: {}, r: 'inputRef', k: undefined, f: false } as any
    const forked = forkUnmountedVNode(vnode, { readonly: true })

    expect(forked.el).toBeNull()
    expect(forked.component).toBeNull()
    expect(forked.anchor).toBeNull()
    expect(forked.suspense).toBeNull()
    expect(forked.ref).toBeNull()
    expect(forked.props?.readonly).toBe(true)
  })
})

import { describe, expect, it } from 'vite-plus/test'
import { effectScope, nextTick, reactive } from 'vue'

import { useFormFields, type FormFieldsSource } from './use-form-fields'

function setup(initial?: FormFieldsSource['model']) {
  const scope = effectScope()
  const props = reactive<FormFieldsSource>({ model: initial })
  const api = scope.run(() => useFormFields({ props }))!
  return { scope, props, api }
}

describe('useFormFields', () => {
  it('按 keys 校验已注册字段，缺失字段视为通过', async () => {
    const { scope, api } = setup({ name: 'a' })
    api.registerField('name', { validate: async () => false })
    api.registerField('age', { validate: async () => true })

    expect(await api.validate(['age'])).toBe(true)
    expect(await api.validate(['missing'])).toBe(true)
    expect(await api.validate()).toBe(false)

    api.unregisterField('name')
    expect(await api.validate()).toBe(true)
    scope.stop()
  })

  it('reset 写回快照并在写入期间关闭校验', async () => {
    const { scope, props, api } = setup({ name: 'a', nested: { x: 1 }, tags: ['x'] })
    let cleared = 0
    api.registerField('name', {
      validate: async () => true,
      clearValidate() {
        cleared += 1
      }
    })

    props.model!.name = 'b'
    props.model!.nested.x = 2
    props.model!.tags.push('y')

    expect(api.shouldValidate()).toBe(true)
    api.reset()
    expect(props.model).toEqual({ name: 'a', nested: { x: 1 }, tags: ['x'] })
    expect(cleared).toBe(1)
    expect(api.shouldValidate()).toBe(false)

    await nextTick()
    expect(api.shouldValidate()).toBe(true)
    scope.stop()
  })

  it('model 引用变更后更新快照，initialModel 优先作为变更前基准', async () => {
    const { scope, props, api } = setup({ name: 'a' })
    expect(api.getBaselineModel()).toEqual({ name: 'a' })

    props.initialModel = { name: 'base' }
    expect(api.getBaselineModel()).toEqual({ name: 'base' })

    props.model = { name: 'next' }
    await nextTick()
    props.initialModel = undefined
    expect(api.getBaselineModel()).toEqual({ name: 'next' })

    props.model!.name = 'edited'
    api.reset()
    expect(props.model!.name).toBe('next')
    scope.stop()
  })

  it('没有 model 时 reset 不抛错', () => {
    const { scope, props, api } = setup(undefined)
    props.model = undefined
    api.reset()
    expect(api.getBaselineModel()).toBeUndefined()
    scope.stop()
  })
})

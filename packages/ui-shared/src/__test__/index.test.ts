import { describe, expect, it } from 'vite-plus/test'

import * as uiShared from '../index'

describe('@veltra/ui-shared', () => {
  it('根入口不聚合组件', () => {
    expect(Object.keys(uiShared)).toEqual([])
  })
})

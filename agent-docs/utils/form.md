---
title: form 表单校验与字段工具
description: 从 @veltra/utils 导出的纯表单核心工具函数：getFieldValue 安全点路径读取、validateField 异步规则校验（required / length / min / max / minLen / maxLen / match / preset / validator）与 isFieldModified 变更判定。
aliases: [validateField, isFieldModified, getFieldValue, 表单校验工具, 变更判定]
keywords:
  [
    getFieldValue,
    validateField,
    isFieldModified,
    ValidateRule,
    PresetRule,
    点路径读取,
    表单校验,
    规则校验,
    变更判定,
    深比较
  ]
---

# form 表单校验与字段工具

`@veltra/utils` 导出三个无 UI 依赖的表单核心函数：`getFieldValue` 按点路径安全读取字段值，`validateField` 按 `ValidateRule` 异步执行单字段校验，`isFieldModified` 判断字段当前值相对基准值是否发生变更。桌面端与移动端 `UForm` / `UFormItem`、`UTableEditor` 均复用这组函数。

## 快速上手

```ts
import { getFieldValue, isFieldModified, validateField } from '@veltra/utils'

const form = { user: { email: 'a.b+1@example.com' }, age: 20 }

console.log(getFieldValue(form, 'user.email')) // => 'a.b+1@example.com'
console.log(getFieldValue(form, 'missing.path')) // => undefined（无控制台告警）

const error = await validateField(form, 'user.email', { required: true, preset: 'email' })
console.log(error) // => undefined（通过）

console.log(isFieldModified({ a: 1, b: 2 }, { b: 2, a: 1 })) // => false
```

## API 签名

```ts
export type PresetRule = 'email' | 'phone' | 'num' | 'url' | 'idCard'

export interface ValidateRule {
  /** 是否必填；true 默认文案「该项不能为空」，字符串为自定义文案 */
  required?: boolean | string
  /** 精确长度（字符串或数组）；[长度, 错误文案] 自定义文案 */
  length?: number | [number, string]
  /** 最小值（number）；[最小值, 错误文案] 自定义文案 */
  min?: number | [number, string]
  /** 最大值（number）；[最大值, 错误文案] 自定义文案 */
  max?: number | [number, string]
  /** 最小长度（字符串或数组）；[最小长度, 错误文案] 自定义文案 */
  minLen?: number | [number, string]
  /** 最大长度（字符串或数组）；[最大长度, 错误文案] 自定义文案 */
  maxLen?: number | [number, string]
  /** 正则匹配（string）；支持 RegExp、字符串正则或 [RegExp, 错误文案] */
  match?: RegExp | [RegExp, string] | string
  /** 预设规则：'email' | 'phone' | 'num' | 'url' | 'idCard' */
  preset?: PresetRule
  /** 自定义校验，最后执行；返回非空字符串表示不通过，返回空串或 undefined / void 表示通过 */
  validator?: (
    value: any,
    data: Record<string, any>
  ) => Promise<string | void | undefined> | string | void | undefined
}

/** 按点路径读取字段值（如 'a.b'、'items.0.name'）；中间段缺失时静默返回 undefined */
export function getFieldValue(target: Record<string, any> | undefined | null, field: string): any

/** 校验指定字段；通过 resolve undefined，失败 resolve 错误文案字符串 */
export function validateField(
  formData: Record<string, any>,
  field: string,
  rules: ValidateRule
): Promise<string | undefined>

/** 判断字段当前值与基准值是否变更；null / undefined / '' 视为等价 */
export function isFieldModified(current: unknown, initial: unknown): boolean
```

## 参数说明

| 参数       | 类型                                       | 默认 | 必填 | 约束                                                                                        |
| ---------- | ------------------------------------------ | ---- | :--: | ------------------------------------------------------------------------------------------- |
| `target`   | `Record<string, any> \| undefined \| null` | —    |  是  | `getFieldValue` 读取源对象；为 `null` / `undefined` 时返回 `undefined`                      |
| `field`    | `string`                                   | —    |  是  | 字段路径，支持 `.` 分隔嵌套对象与数组下标；空串返回 `undefined`                             |
| `formData` | `Record<string, any>`                      | —    |  是  | `validateField` 表单数据对象，会透传给 `rules.validator(value, formData)`                   |
| `rules`    | `ValidateRule`                             | —    |  是  | 规则执行顺序：`required` → 其余声明规则按对象键序 → `validator`；空值跳过非 `required` 规则 |
| `current`  | `unknown`                                  | —    |  是  | `isFieldModified` 当前值                                                                    |
| `initial`  | `unknown`                                  | —    |  是  | `isFieldModified` 基准值                                                                    |

## 方法与事件

- `getFieldValue(target, field)` — **同步**。单层键直接索引；含 `.` 时逐段下钻，任一段为 `null` / `undefined` 或非对象时直接返回 `undefined`，不打印控制台告警。
- `validateField(formData, field, rules)` — **异步**。空值定义为 `undefined`、`null`、`''` 与空数组 `[]`（`0` 与 `false` 不视为空）。`required` 以外的内置规则遇到空值直接跳过；`match` 在每次 `.test()` 前重置带 `g` / `y` 标志正则的 `lastIndex`；`preset` 校验规则：`email` 支持 `.` / `+` / `%`、`url` 校验 `http:` / `https:` / `ftp:` 协议与合法主机（含端口与 `localhost`）、`idCard` 支持 18 位含大小写 `X`/`x`。自定义 `validator` 抛异常时 Promise 原样 reject。
- `isFieldModified(current, initial)` — **同步**。使用 `Object.is` 判定同值（`NaN` 与 `NaN` 为未变更）；`null` / `undefined` / `''` 三者互相视为未变更；`Date` 比较时间戳；数组与普通对象做键序无关的深比较。

## 典型示例

### 组合多种规则校验单字段

```ts
import { validateField } from '@veltra/utils'

const data = { code: 'AB12', score: 0, website: 'https://example.com:8080/docs' }

console.log(await validateField(data, 'code', { required: true, length: [4, '编码必须为 4 位'] }))
// => undefined

console.log(await validateField(data, 'score', { required: true, min: 0, max: 100 }))
// => undefined

console.log(await validateField(data, 'website', { preset: 'url' }))
// => undefined
```

### 对比变更前后的复杂字段值

```ts
import { isFieldModified } from '@veltra/utils'

const baseline = { createdAt: new Date('2026-01-01'), meta: { a: 1, b: 2 }, remark: '' }
const current = { createdAt: new Date('2026-01-01'), meta: { b: 2, a: 1 }, remark: undefined }

console.log(isFieldModified(current.createdAt, baseline.createdAt)) // => false
console.log(isFieldModified(current.meta, baseline.meta)) // => false
console.log(isFieldModified(current.remark, baseline.remark)) // => false
```

## 注意事项

> [!WARNING]
>
> - `isFieldModified` 将 `null`、`undefined`、`''` 视为等价空值，但空数组 `[]` 与 `undefined` 视为已变更。
> - `validateField` 中 `0` 与 `false` 不视为空值：`{ required: true }` 校验 `0` 或 `false` 均通过；需要勾选必选时用 `validator: (v) => (v ? undefined : '请先同意')`。
> - `validateField` 仅校验传入的 `rules`，不感知组件的 `readonly` 或隐藏状态；在 `UForm` 中由 `UFormItem` 负责跳过只读与 `span: 0` 字段。

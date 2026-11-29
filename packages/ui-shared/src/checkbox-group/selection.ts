/** 返回 false 表示值不可选（沿用 `!value`），调用方不写回 model。 */
export function nextCheckboxGroupModel(
  model: any[] | undefined,
  value: unknown,
  checked: boolean
): any[] | undefined | false {
  if (!value) return false
  if (checked) return [...(model ?? []), value]
  return model?.filter((item) => item !== value)
}

export function isCheckboxGroupItemChecked(model: any[] | undefined, value: unknown): boolean {
  if (!value || !model) return false
  return model.includes(value)
}

export function checkboxGroupItemLabel(
  items: Array<Record<string, any>>,
  value: unknown,
  valueKey: string,
  labelKey: string
): unknown {
  return items.find((item) => item[valueKey] === value)?.[labelKey]
}

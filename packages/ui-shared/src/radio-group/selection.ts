export function radioGroupSelectedLabel(
  items: Record<string, any>[],
  model: unknown,
  valueKey: string,
  labelKey: string
): unknown {
  return items.find((item) => item[valueKey] === model)?.[labelKey]
}

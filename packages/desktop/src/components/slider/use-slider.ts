function decimalPlaces(value: number): number {
  const s = String(value)
  const e = s.indexOf('e-')
  const d = s.indexOf('.')
  return e !== -1
    ? (d === -1 ? 0 : e - d - 1) + Number(s.slice(e + 2))
    : d === -1
      ? 0
      : s.length - d - 1
}

export const clampValue = (v: number, min: number, max: number) =>
  v < min ? min : v > max ? max : v

export function snapValue(value: number, min: number, max: number, step?: number): number {
  if (max <= min) return min
  if (!step || step <= 0) return clampValue(Math.round(value), min, max)
  const precision = Math.max(decimalPlaces(min), decimalPlaces(step))
  return Number(
    clampValue(Math.round((value - min) / step) * step + min, min, max).toFixed(precision)
  )
}

export const valueToRatio = (value: number, min: number, max: number) =>
  max <= min ? 0 : clampValue((value - min) / (max - min), 0, 1)

export const ratioToValue = (ratio: number, min: number, max: number, step?: number) =>
  snapValue(min + clampValue(ratio, 0, 1) * (max - min), min, max, step)

export function buildTicks(min: number, max: number, step?: number): number[] {
  if (!step || step <= 0 || max <= min) return []
  const count = Math.ceil((max - min) / step)
  const precision = Math.max(decimalPlaces(min), decimalPlaces(step))
  const out: number[] = []
  for (let i = 0; i < count; i++) {
    out.push(valueToRatio(Number((min + i * step).toFixed(precision)), min, max) * 100)
  }
  out.push(100)
  return out
}

/** 只读时不改选中值；否则取这次点击后原生 checkbox 的 checked。 */
export function nextCheckboxChecked(event: MouseEvent, isReadonly: boolean): boolean | undefined {
  if (isReadonly) return
  return (event.target as HTMLInputElement).checked
}

/** 未勾选时半选也算选中外观。 */
export function isCheckboxChecked(checked: boolean | undefined, indeterminate?: boolean): boolean {
  return !!checked || !!indeterminate
}

/** 只读时不改选中值，并把被点击拨动的原生 checkbox 拨回；否则取这次点击后原生 checkbox 的 checked。 */
export function nextCheckboxChecked(event: MouseEvent, isReadonly: boolean): boolean | undefined {
  if (isReadonly) {
    // 原生 checkbox 没有 readonly：被拦截的点击已把它拨动，而选中值未变、`:checked` 不会重刷；
    // 不拨回的话解除只读后的第一次点击只是「拨回」，看起来点不动
    const target = event.target as HTMLInputElement
    target.checked = !target.checked
    return undefined
  }
  return (event.target as HTMLInputElement).checked
}

/** 未勾选时半选也算选中外观。 */
export function isCheckboxChecked(checked: boolean | undefined, indeterminate?: boolean): boolean {
  return !!checked || !!indeterminate
}

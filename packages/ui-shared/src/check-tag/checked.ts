/** modelValue 优先于 checked；都没有则未选。 */
export function checkTagChecked(modelValue?: boolean, checked?: boolean): boolean {
  return modelValue ?? checked ?? false
}

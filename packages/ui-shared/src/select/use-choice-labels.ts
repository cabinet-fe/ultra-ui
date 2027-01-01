import { fieldKey } from '@veltra/utils'
import { computed } from 'vue'

export function useChoiceLabels(props: {
  items: Record<string, any>[]
  labelKey?: string
  valueKey?: string
}) {
  const labelKey = computed(() => fieldKey(props.labelKey, 'label'))
  const valueKey = computed(() => fieldKey(props.valueKey, 'value'))
  const labels = computed(
    () => new Map(props.items.map((item) => [item[valueKey.value], item[labelKey.value]]))
  )
  return { labelKey, valueKey, labels }
}

<template>
  <FormControl>
    <div v-if="!readonly" v-bind="$attrs" :class="[cls.b, cls.m(size), bem.is('divider', divider)]">
      <UCheckbox
        v-for="item of items"
        :key="item[valueKey]"
        :model-value="getCheckStatus(item)"
        @update:model-value="handleUpdate($event, item)"
        :disabled
        :readonly
        :size
      >
        {{ item[labelKey] }}
      </UCheckbox>
    </div>

    <div v-else-if="model?.length" :class="[cls.m(size), cls.e('readonly-tags')]">
      <div :class="cls.e('tags')">
        <UTag v-for="tag of model" :key="tag">
          {{ getLabel(tag) }}
        </UTag>
      </div>
    </div>

    <template v-else>
      {{ FORM_EMPTY_CONTENT }}
    </template>

    <template #preview="{ value }">{{ value.map(getLabel).join('、') }}</template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { useFormControl } from '@veltra/compositions'
import { useChoiceLabels } from '@veltra/ui-shared'
import { FORM_EMPTY_CONTENT } from '@veltra/utils'

import { bem } from '../../shared/bem'
import type { CheckboxGroupEmits, CheckboxGroupProps } from '../../types/checkbox-group'
import { UCheckbox } from '../checkbox'
import { UTag } from '../tag'

defineOptions({ name: 'UCheckboxGroup', inheritAttrs: false })

const props = withDefaults(defineProps<CheckboxGroupProps>(), {
  disabled: undefined,
  readonly: undefined
})
defineEmits<CheckboxGroupEmits>()

const cls = bem('checkbox-group')

const { labelKey, valueKey, labels } = useChoiceLabels(props)

const localModel = defineModel<any[]>()
const { model, FormControl, size, disabled, readonly } = useFormControl(props, localModel)

const getCheckStatus = (item: Record<string, string | number>): boolean => {
  const value = item[valueKey.value]
  return model.value?.includes(value) ?? false
}

const handleUpdate = (checked: boolean, item: Record<string, string | number>) => {
  const value = item[valueKey.value]
  if (value == null) return
  if (checked) {
    model.value = [...(model.value ?? []), value]
  } else {
    model.value = model.value?.filter((v) => v !== value)
  }
}

const getLabel = (value: unknown) => labels.value.get(value) ?? value
</script>

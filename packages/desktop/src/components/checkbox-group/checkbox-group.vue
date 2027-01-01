<template>
  <FormControl>
    <div v-if="!readonly" v-bind="$attrs" :class="[cls.b, cls.m(size), bem.is('block', block)]">
      <u-checkbox
        v-for="item of items"
        :key="item[valueKey]"
        :model-value="model?.includes(item[valueKey])"
        @update:model-value="handleUpdate($event, item[valueKey])"
        :disabled="disabled"
        :readonly="readonly"
        :size="size"
      >
        {{ item[labelKey] }}
      </u-checkbox>
    </div>

    <div v-else-if="model?.length" :class="[cls.m(size), cls.e('readonly-tags')]">
      <div :class="cls.e('tags')">
        <ReadonlyTags :labels="getLabels(model)" :limit="readonlyVisibilityLimit" />
      </div>
    </div>

    <template v-else>
      {{ FORM_EMPTY_CONTENT }}
    </template>
    <template #preview="{ value }">
      <ReadonlyTags :labels="getLabels(value)" :limit="readonlyVisibilityLimit" />
    </template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { useFormControl } from '@veltra/compositions'
import { useChoiceLabels } from '@veltra/ui-shared'
import { bem, FORM_EMPTY_CONTENT } from '@veltra/utils'

import type { CheckboxGroupProps, CheckboxGroupEmits } from '../../types'
import { ReadonlyTags } from '../_internal/readonly-tags'
import { UCheckbox } from '../checkbox'

defineOptions({ name: 'UCheckboxGroup', inheritAttrs: false })

const props = withDefaults(defineProps<CheckboxGroupProps>(), {
  disabled: undefined,
  readonly: undefined
})

defineEmits<CheckboxGroupEmits>()
const localModel = defineModel<any[]>()
const { model, FormControl, size, disabled, readonly } = useFormControl(props, localModel)

const cls = bem('checkbox-group')

const { labelKey, valueKey, labels } = useChoiceLabels(props)

function handleUpdate(checked: boolean, value: string | number) {
  if (checked) {
    model.value = [...(model.value ?? []), value]
  } else {
    model.value = model.value?.filter((v) => v !== value)
  }
}

function getLabels(values: unknown[]) {
  return values.map((value) => String(labels.value.get(value) ?? value))
}
</script>

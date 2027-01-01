<template>
  <FormControl>
    <div v-if="!readonly" v-bind="$attrs" :class="[cls.b, cls.m(size), bem.is('divider', divider)]">
      <URadio
        v-for="item of items"
        :key="item[valueKey]"
        :value="item[valueKey]"
        :model-value="model"
        @update:model-value="handleUpdate($event, item)"
        :disabled="disabledItem?.(item) || disabled"
        :readonly
        :size
      >
        {{ item[labelKey] }}
      </URadio>
    </div>

    <template v-else>
      {{ labels.get(model) ?? FORM_EMPTY_CONTENT }}
    </template>

    <template #preview="{ value }">{{ labels.get(value) ?? value }}</template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { useFormControl } from '@veltra/compositions'
import { useChoiceLabels } from '@veltra/ui-shared'
import { FORM_EMPTY_CONTENT } from '@veltra/utils'

import { bem } from '../../shared/bem'
import type { RadioGroupEmits, RadioGroupProps } from '../../types/radio-group'
import URadio from '../radio/radio.vue'

defineOptions({ name: 'URadioGroup', inheritAttrs: false })

const props = withDefaults(defineProps<RadioGroupProps>(), {
  disabled: undefined,
  readonly: undefined
})

const emitEvent = defineEmits<RadioGroupEmits>()
const localModel = defineModel<any>()
const { model, FormControl, size, disabled, readonly, emit } = useFormControl(
  props,
  localModel,
  emitEvent
)

const cls = bem('radio-group')

const { labelKey, valueKey, labels } = useChoiceLabels(props)

const handleUpdate = (value: any, item: Record<string, any>) => {
  model.value = value
  emit('change', item)
}
</script>

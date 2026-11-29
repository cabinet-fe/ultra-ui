<template>
  <label :class="classList">
    <input
      type="radio"
      :class="cls.e('native')"
      :value="value"
      v-model="model"
      :disabled="disabled"
    />

    <section :class="cls.e('button')">
      <span :class="cls.e('inner')"></span>
    </section>

    <span :class="cls.e('label')">
      <slot>{{ label }}</slot>
    </span>
  </label>
</template>

<script lang="ts" setup>
import './style'
import { useFormFallbackProps } from '@veltra/compositions'
import { isRadioChecked } from '@veltra/ui-shared/radio/checked.ts'
import { bem } from '@veltra/utils'
import { injectFormContext } from '@veltra/utils'
import { computed } from 'vue'

import type { RadioProps, RadioEmits } from '../../types'

defineOptions({ name: 'URadio' })

const model = defineModel<any>()

const props = withDefaults(defineProps<RadioProps>(), { disabled: undefined })

defineEmits<RadioEmits>()

const cls = bem('radio')

const { formProps } = injectFormContext()

const { size, disabled } = useFormFallbackProps([formProps ?? {}, props], {
  size: 'default',
  disabled: false
})

const radioChecked = computed(() => isRadioChecked(model.value, props.value))

const classList = computed(() => {
  return [
    cls.b,
    cls.m(size.value),
    bem.is('disabled', disabled.value),
    bem.is('checked', radioChecked.value)
  ]
})
</script>

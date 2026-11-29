<template>
  <button :class="classList" type="button" ref="buttonRef" v-ripple="ripple" @click="handleClick">
    <u-icon v-if="loading" :class="[bem.is('loading')]" :size="iconSize">
      <component :is="loadingIcon" />
    </u-icon>

    <u-icon v-if="!!icon && iconPosition === 'left' && !loading" :size="iconSize">
      <component :is="icon" />
    </u-icon>

    <slot />

    <u-icon v-if="!!icon && iconPosition === 'right'" :size="iconSize">
      <component :is="icon" />
    </u-icon>
  </button>
</template>

<script lang="ts" setup>
import './style'
import { useFallbackProps } from '@veltra/compositions'
import { vRipple } from '@veltra/directives'
import { Loading } from '@veltra/icons'
import { buttonClassList, handleButtonClick } from '@veltra/ui-shared/button/button-state.ts'
import { bem } from '@veltra/utils'
import { computed, shallowRef } from 'vue'

import type { ButtonEmits, ButtonProps, _ButtonExposed, ComponentSize } from '../../types'
import { UIcon } from '../icon'

defineOptions({ name: 'UButton' })

const props = withDefaults(defineProps<ButtonProps>(), {
  iconPosition: 'left',
  loadingIcon: () => Loading,
  disabled: false,
  propagate: true
})

const { size } = useFallbackProps([props], { size: 'default' as ComponentSize })

const emit = defineEmits<ButtonEmits>()

const cls = bem('button')

const classList = computed(() => buttonClassList(cls, bem, props, size.value))

const ripple = computed(() => {
  if (props.disabled || props.loading) return false
  // plain / text 变体无底色，波纹用类型色才能看清
  if ((props.plain || props.text) && props.type) {
    return bem.is(`ripple-${props.type}`)
  }
  return true
})

const handleClick = (event: MouseEvent) => {
  handleButtonClick(event, props, (click) => emit('click', click))
}

const buttonRef = shallowRef<HTMLButtonElement>()

const exposed: _ButtonExposed = { el: buttonRef }

defineExpose(exposed)
</script>

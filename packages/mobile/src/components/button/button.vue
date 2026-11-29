<template>
  <button :class="classList" type="button" ref="buttonRef" @click="handleClick">
    <span v-if="loading" :class="[iconCls, bem.is('loading')]" :style="iconStyle">
      <component :is="loadingIcon" />
    </span>

    <span v-else-if="!!icon && iconPosition === 'left'" :class="iconCls" :style="iconStyle">
      <component :is="icon" />
    </span>

    <slot />

    <span v-if="!!icon && iconPosition === 'right'" :class="iconCls" :style="iconStyle">
      <component :is="icon" />
    </span>
  </button>
</template>

<script lang="ts" setup>
import './style'
import { useFallbackProps } from '@veltra/compositions'
import { Loading } from '@veltra/icons'
import { buttonClassList, handleButtonClick } from '@veltra/ui-shared/button/button-state.ts'
import { type ComponentSize, withUnit } from '@veltra/utils'
import { computed, shallowRef } from 'vue'

import { bem } from '../../shared/bem'
import type { ButtonEmits, ButtonProps, _ButtonExposed } from '../../types/button'

defineOptions({ name: 'UButton' })

const props = withDefaults(defineProps<ButtonProps>(), {
  iconPosition: 'left',
  loadingIcon: () => Loading,
  disabled: false,
  propagate: true
})

const emit = defineEmits<ButtonEmits>()

const cls = bem('button')

const { size } = useFallbackProps([props], { size: 'default' as ComponentSize })

const classList = computed(() => buttonClassList(cls, bem, props, size.value))

const iconCls = cls.e('icon')

const iconStyle = computed(() => ({ fontSize: withUnit(props.iconSize, 'px') }))

const handleClick = (event: MouseEvent) => {
  handleButtonClick(event, props, (click) => emit('click', click))
}

const buttonRef = shallowRef<HTMLButtonElement>()

const exposed: _ButtonExposed = { el: buttonRef }

defineExpose(exposed)
</script>

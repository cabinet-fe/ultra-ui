<template>
  <FormControl>
    <u-tip
      v-bind="$attrs"
      trigger="click"
      :class="cls.e('panel')"
      v-model:visible="visible"
      :disabled="disabled || readonly"
    >
      <span :class="className" :style="{ backgroundColor: color }"> </span>

      <template #content>
        <PaletteSV ref="palette-sv" />

        <PaletteHue ref="palette-hue" />

        <PaletteAlpha ref="palette-alpha" />

        <PaletteColorSwitch :color="color" @update:color="handleColorInput" @clear="handleClear" />
      </template>
    </u-tip>
    <template #preview="{ value }">
      <span :class="cls.b" :style="{ backgroundColor: value }" :title="value" />
    </template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { useFormControl, useUserAction } from '@veltra/compositions'
import { bem } from '@veltra/utils'
import { computed, provide, shallowRef, useTemplateRef, watch } from 'vue'

import type { PaletteEmits, PaletteProps } from '../../types'
import { UTip } from '../tip'
import { HSV2RGB, RGB2HEX, HEX2RGBA, RGB2HSV } from './color-transform'
import { PaletteDIKey } from './di'
import PaletteAlpha from './palette-alpha.vue'
import PaletteColorSwitch from './palette-color-switch.vue'
import PaletteHue from './palette-hue.vue'
import PaletteSV from './palette-sv.vue'
import { useHSV } from './use-hsv'

defineOptions({ name: 'UPalette', inheritAttrs: false })

const props = withDefaults(defineProps<PaletteProps>(), {
  disabled: undefined,
  readonly: undefined
})

const emitEvent = defineEmits<PaletteEmits>()
const localModel = defineModel<string>()
const {
  model: color,
  FormControl,
  size,
  disabled,
  readonly,
  emit
} = useFormControl(props, localModel, emitEvent)

const cls = bem('palette')

const className = computed(() => {
  return [cls.b, cls.m(size.value), bem.is('no-color', !color.value)]
})

const { HSV, alpha, ...rest } = useHSV()

const RGB = computed(() => HSV2RGB(HSV))
const { userAction, isUserActive } = useUserAction()

const visible = shallowRef(false)

/** 清除时跳过一次内部状态到 color 的同步，防止 updateAlpha 把已清空的 color 覆盖回来 */
let skipColorUpdate = false

const handleClear = userAction(() => {
  if (alpha.value !== 1) {
    skipColorUpdate = true
  }
  color.value = ''
  rest.updateAlpha(1)
  visible.value = false
  emit('change', '')
})

const handleColorInput = (value: string) => {
  color.value = value
  emit('change', value)
}

watch([alpha, RGB], ([alpha, RGB]) => {
  if (skipColorUpdate) {
    skipColorUpdate = false
    return
  }

  // 仅用户操作（拖动取色/色相/透明度）驱动回写。初始化与外部回显也会走一遍
  // color → HSV 同步，不能把规范化后的值（如 #1890ff → #1890FF）写回 model
  if (!isUserActive()) return

  const next = `#${RGB2HEX(RGB, alpha)}`
  color.value = next
  emit('change', next)
})

const paletteSVRef = useTemplateRef('palette-sv')
const paletteHueRef = useTemplateRef('palette-hue')
const paletteAlphaRef = useTemplateRef('palette-alpha')

watch(
  color,
  (color) => {
    if (!color) return
    if (isUserActive()) return

    const parsed = HEX2RGBA(color)
    // 无法解析的颜色（如非法字符）视为未绑定，跳过同步，避免把 NaN 写回 modelValue
    if (!parsed) return

    const { RGB, alpha } = parsed
    const hsv = RGB2HSV(RGB)
    rest.updateHue(hsv.h)
    rest.updateSV({ s: hsv.s, v: hsv.v })
    rest.updateAlpha(alpha)

    paletteSVRef.value?.init()
    paletteHueRef.value?.init()
    paletteAlphaRef.value?.init()
  },
  { immediate: true }
)

provide(PaletteDIKey, { cls, HSV, RGB, alpha, userAction, isUserActive, ...rest })
</script>

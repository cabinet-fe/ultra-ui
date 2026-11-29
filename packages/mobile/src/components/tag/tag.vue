<template>
  <span :class="className">
    <span :class="cls.e('content')">
      <slot />
    </span>

    <UIcon v-if="closable" :class="cls.e('icon-close')" @click.stop="handleClose">
      <Close />
    </UIcon>
  </span>
</template>

<script lang="ts" setup>
import './style'
import { useFormFallbackProps } from '@veltra/compositions'
import { Close } from '@veltra/icons/normal'
import { tagClassList } from '@veltra/ui-shared/tag/tag-class.ts'
import { injectFormContext } from '@veltra/utils'
import { computed } from 'vue'

import { bem } from '../../shared/bem'
import type { TagEmits, TagProps } from '../../types/tag'
import { UIcon } from '../icon'

defineOptions({ name: 'UTag' })

const cls = bem('tag')

const props = defineProps<TagProps>()

const emit = defineEmits<TagEmits>()

const { formProps } = injectFormContext()
const { size } = useFormFallbackProps([formProps ?? {}, props], { size: 'default' })

const handleClose = () => {
  emit('close')
}

const className = computed(() => tagClassList(cls, bem, props, size.value))
</script>

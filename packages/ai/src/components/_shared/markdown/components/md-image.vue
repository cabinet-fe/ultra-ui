<template>
  <span :class="[cls.e('image-frame'), bem.is(status)]">
    <span v-if="status === 'loading'" :class="cls.e('image-skeleton')" aria-hidden="true" />
    <span v-if="status === 'error'" :class="cls.e('image-error')">
      {{ alt || '图片加载失败' }}
    </span>
    <img
      v-if="status !== 'error'"
      ref="imgRef"
      :class="cls.e('image')"
      :src
      :alt
      :title="title || undefined"
      loading="lazy"
      decoding="async"
      @load="status = 'loaded'"
      @error="status = 'error'"
      @click="emit('preview', src, alt || undefined)"
    />
    <span v-if="status !== 'error'" :class="cls.e('image-zoom')" aria-hidden="true">
      <ZoomIn :class="cls.e('action-icon')" />
    </span>
    <span v-if="alt && status !== 'error'" :class="cls.e('image-caption')">
      {{ alt }}
    </span>
  </span>
</template>

<script lang="ts" setup>
import { ZoomIn } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'

defineOptions({ name: 'AiMdImage' })

const { src, alt = '', title } = defineProps<{ src: string; alt?: string; title?: string }>()

const emit = defineEmits<{ preview: [src: string, alt?: string] }>()

const cls = bem('ai-md')
const imgRef = useTemplateRef<HTMLImageElement>('imgRef')
const status = ref<'loading' | 'loaded' | 'error'>('loading')

/** 命中浏览器缓存时可能不触发 load 事件，主动同步状态 */
const syncLoaded = () => {
  const img = imgRef.value
  if (img?.complete && img.naturalWidth > 0) status.value = 'loaded'
}

watch(
  () => src,
  async () => {
    status.value = 'loading'
    await nextTick()
    syncLoaded()
  }
)

onMounted(syncLoaded)
</script>

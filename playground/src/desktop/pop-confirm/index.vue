<template>
  <div class="demo">
    <section>
      <h3>基础用法 · reference 插槽是触发元素，confirm / cancel 事件由外部处理</h3>
      <div class="row">
        <u-pop-confirm title="确认删除这条记录吗？" @confirm="confirmed++" @cancel="cancelled++">
          <template #reference>
            <u-button type="danger" plain>删除</u-button>
          </template>
        </u-pop-confirm>
        <span class="hint">确认 {{ confirmed }} 次 / 取消 {{ cancelled }} 次</span>
      </div>
      <p class="tip">默认 trigger="click"、direction="bottom"；点确认或取消都会自动关闭。</p>
    </section>

    <section>
      <h3>自定义文案与图标 · confirm-text / cancel-text / icon</h3>
      <u-pop-confirm
        title="离开后未保存内容会丢失"
        confirm-text="离开"
        cancel-text="留下"
        :icon="Warning"
        icon-color="var(--u-color-warning)"
      >
        <template #reference>
          <u-button>离开页面</u-button>
        </template>
      </u-pop-confirm>
    </section>

    <section>
      <h3>hover 触发与对齐 · trigger / direction / alignment 直接透传 UTip</h3>
      <u-pop-confirm
        title="悬停即出现，移出自动关闭"
        trigger="hover"
        direction="right"
        alignment="start"
      >
        <template #reference>
          <u-button>hover 右侧</u-button>
        </template>
      </u-pop-confirm>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, UPopConfirm } from '@veltra/desktop'
import { Warning } from '@veltra/icons/normal'
import { shallowRef } from 'vue'

const confirmed = shallowRef(0)
const cancelled = shallowRef(0)
</script>

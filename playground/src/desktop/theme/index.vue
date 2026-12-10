<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 编辑当前主题，改动实时写回 :root</h3>
      <u-theme style="height: 360px" />
      <p class="tip">
        面板自带边框与 680px 高度（内联 height 可覆盖），操作即 render，全站 token 同步变化。
      </p>
    </section>

    <section>
      <h3>theme · 改独立副本，配合 ref 暴露方法</h3>
      <div class="row" style="margin-bottom: 12px">
        <u-button size="small" @click="themeRef2?.applyLightPreset()">浅色预设</u-button>
        <u-button size="small" @click="themeRef2?.applyDarkPreset()">深色预设</u-button>
        <u-button size="small" @click="themeRef2?.reset()">恢复基线</u-button>
        <u-button size="small" @click="themeRef2?.exportTheme()">导出 JSON</u-button>
      </div>
      <u-theme ref="themeRef2" :theme="customTheme" style="height: 360px" />
      <p class="tip">
        warmPaperTheme.new({...}) 造副本；确认效果后调 loadTheme(customTheme) 才成为当前主题。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { ThemeExposed } from '@veltra/desktop'
import { UButton, UTheme } from '@veltra/desktop'
import { warmPaperTheme } from '@veltra/styles/theme'
import { shallowRef } from 'vue'

const customTheme = warmPaperTheme.new({ color: { primary: '#7c3aed' } })
const themeRef2 = shallowRef<ThemeExposed>()
</script>

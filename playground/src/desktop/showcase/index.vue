<template>
  <div class="showcase" style="max-width: 1320px; margin: 0 auto; padding: 24px 24px 64px">
    <header style="text-align: center; margin-bottom: 28px">
      <h2 style="margin: 0 0 8px; font-size: 26px; color: var(--u-text-color-title)">
        桌面端组件综合展示
      </h2>
      <p class="text-sm text-second" style="margin: 0 0 20px">
        切换场景，查看不同业务形态下 60+ 组件的组合用法。
      </p>
      <div style="display: flex; justify-content: center; overflow-x: auto">
        <u-segment v-model="activeScene" :items="sceneItems" size="large" />
      </div>
    </header>

    <main style="min-height: 520px">
      <keep-alive>
        <component :is="currentComponent" />
      </keep-alive>
    </main>
  </div>
</template>

<script lang="ts" setup>
import { USegment } from '@veltra/desktop'
import { computed, markRaw, shallowRef } from 'vue'
import type { Component } from 'vue'

import './shared.css'
import SceneData from './scenes/scene-data.vue'
import SceneDevtools from './scenes/scene-devtools.vue'
import SceneOverview from './scenes/scene-overview.vue'
import SceneSettings from './scenes/scene-settings.vue'
import SceneWorkspace from './scenes/scene-workspace.vue'

type SceneKey = 'overview' | 'workspace' | 'data' | 'settings' | 'devtools'

const sceneItems: { value: SceneKey; label: string; component: Component }[] = [
  { value: 'overview', label: '工作台概览', component: markRaw(SceneOverview) },
  { value: 'workspace', label: '项目与看板', component: markRaw(SceneWorkspace) },
  { value: 'data', label: '数据资产中心', component: markRaw(SceneData) },
  { value: 'settings', label: '表单与配置', component: markRaw(SceneSettings) },
  { value: 'devtools', label: '开发者工具', component: markRaw(SceneDevtools) }
]

const activeScene = shallowRef<SceneKey>('overview')

const currentComponent = computed(
  () => sceneItems.find((item) => item.value === activeScene.value)?.component ?? SceneOverview
)
</script>

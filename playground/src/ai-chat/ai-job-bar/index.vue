<template>
  <div class="demo">
    <section>
      <h3>基础用法 · jobs 只给 id / kind / label / status，kind 决定图标</h3>
      <UAiJobBar :jobs="jobs" />
      <p class="tip">status 为 running 时文字跑扫光；jobs 为空数组时整条作业条不渲染。</p>
    </section>

    <section>
      <h3>default-expanded=false · 只留一行「作业 · N」摘要，点击才展开</h3>
      <UAiJobBar :jobs="jobs" :default-expanded="false" />
    </section>

    <section>
      <h3>tool-icons · kind 不在内置规则表时用自定义图标补</h3>
      <UAiJobBar :jobs="customJobs" :tool-icons="{ deploy: Upload }" />
    </section>
  </div>
</template>

<script lang="ts" setup>
import { type ChatJob, UAiJobBar } from '@veltra/ai'
import { Upload } from '@veltra/icons/normal'

const jobs: ChatJob[] = [
  { id: 'job-1', kind: 'bash', label: '执行 bun run lint 与增量单测', status: 'running' },
  { id: 'job-2', kind: 'fs', label: '扫描 playground/src/ai-chat 目录', status: 'done' },
  { id: 'job-3', kind: 'net', label: '同步远程模型目录（超时重试）', status: 'error' }
]

const customJobs: ChatJob[] = [
  { id: 'job-4', kind: 'deploy', label: '推送 @veltra/ai 预览版', status: 'running' }
]
</script>

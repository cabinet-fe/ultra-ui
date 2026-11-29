<template>
  <div class="demo">
    <section>
      <h3>基础用法 · ChatToolCall + 可选 tool 元信息（标题与图标）</h3>
      <div class="stack" style="width: 100%">
        <UAiToolCall :tool-call="runningCall" :tool="testTool" />
        <UAiToolCall :tool-call="successCall" :tool="readTool" />
      </div>
      <p class="tip">body 默认用等宽 &lt;pre&gt; 展示 arguments / result / error 原文。</p>
    </section>

    <section>
      <h3>status · 失败与拒绝（终态自动折叠，展开可见错误原文）</h3>
      <div class="stack" style="width: 100%">
        <UAiToolCall :tool-call="errorCall" />
        <UAiToolCall :tool-call="rejectedCall" :tool="deleteTool" />
      </div>
    </section>

    <section>
      <h3>awaiting-confirm · 必须监听 respond 改状态，否则按钮点了没反应</h3>
      <UAiToolCall :tool-call="confirmCall" :tool="deleteTool" @respond="respond" />
      <p class="tip">
        不传 tool 时标题回退为 name；renderTo: 'panel' 的工具 body 只留「查看面板」入口。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { type ChatToolCall, type ChatToolMeta, UAiToolCall } from '@veltra/ai'
import { ref } from 'vue'

const testTool: ChatToolMeta = { name: 'runTests', label: '运行测试' }
const readTool: ChatToolMeta = { name: 'readFile', label: '读取配置' }
const deleteTool: ChatToolMeta = { name: 'deleteFile', label: '删除文件' }

const runningCall: ChatToolCall = {
  id: 'tc-running',
  name: 'runTests',
  arguments: '{"command":"bun run test"}',
  status: 'running'
}

const successCall: ChatToolCall = {
  id: 'tc-success',
  name: 'readFile',
  arguments: '{"path":"packages/ai/package.json"}',
  status: 'success',
  result: '{"name":"@veltra/ai","version":"0.2.0"}'
}

const errorCall: ChatToolCall = {
  id: 'tc-error',
  name: 'fetchSchema',
  arguments: '{"endpoint":"/api/schema"}',
  status: 'error',
  error: 'Request timeout after 5000ms'
}

const rejectedCall: ChatToolCall = {
  id: 'tc-rejected',
  name: 'deleteFile',
  arguments: '{"path":"/etc/hosts"}',
  status: 'rejected'
}

const confirmCall = ref<ChatToolCall>({
  id: 'tc-confirm',
  name: 'deleteFile',
  arguments: '{"path":"/tmp/demo.log"}',
  status: 'awaiting-confirm'
})

const respond = (approved: boolean) => {
  Object.assign(confirmCall.value, { status: approved ? 'success' : 'rejected' })
}
</script>

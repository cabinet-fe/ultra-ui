<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 绑文本、v-model:attachments 绑附件，send 回传两者</h3>
      <UAiComposer v-model="text" v-model:attachments="files" @send="onSend" />
      <p class="tip">
        清空发生在 send 之前（先发 update:modelValue / update:attachments），@send 里的 content /
        attachments 是快照。{{ sent }}
      </p>
    </section>

    <section>
      <h3>running · 生成中且输入为空时显示停止按钮，有内容则变发送（入队）</h3>
      <div class="row">
        <UAiComposer v-model="draft" :running="running" style="flex: 1" @abort="running = false" />
        <UButton size="small" plain @click="running = true">进入生成中</UButton>
      </div>
    </section>

    <section>
      <h3>toolbar-left / toolbar-right · 上下文、用量、模型全靠插槽装配</h3>
      <UAiComposer v-model="slotText">
        <template #toolbar-left="{ disabled, addAttachments }">
          <UAiContextPicker
            :items="contexts"
            :disabled="disabled"
            @add-attachments="addAttachments"
          />
        </template>
        <template #toolbar-right="{ disabled }">
          <UAiContextUsage :usage="usage" :last-request-usage="usage" :context-window="128_000" />
          <UAiModelPicker v-model="model" :models="models" :disabled="disabled" />
        </template>
      </UAiComposer>
      <p class="tip">插槽作用域已给出 disabled / addAttachments，宿主不必再判禁用。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import {
  type AiContextPickerItem,
  type ChatAttachment,
  type ChatModel,
  type ChatTokenUsage,
  UAiComposer,
  UAiContextPicker,
  UAiContextUsage,
  UAiModelPicker
} from '@veltra/ai'
import { UButton } from '@veltra/desktop'
import { Books } from '@veltra/icons/normal'
import { ref } from 'vue'

const text = ref('')
const draft = ref('')
const slotText = ref('')
const files = ref<ChatAttachment[]>([])
const running = ref(false)
const sent = ref('')
const model = ref('pro')

const onSend = (content: string, attachments: ChatAttachment[]) => {
  sent.value = `上次发送：${content || '[仅附件]'} · ${attachments.length} 个附件`
}

const models: ChatModel[] = [
  { id: 'pro', label: 'Veltra Pro', description: '128K 上下文', contextWindow: 128_000 },
  { id: 'lite', label: 'Veltra Lite', description: '32K 轻量快速' }
]
const contexts: AiContextPickerItem[] = [
  { key: 'docs', label: '引用组件文档', description: '附加 @veltra/ai 接口说明', icon: Books }
]
const usage: ChatTokenUsage = {
  promptTokens: 61_000,
  completionTokens: 9_400,
  totalTokens: 70_400,
  cacheHitTokens: 12_000
}
</script>

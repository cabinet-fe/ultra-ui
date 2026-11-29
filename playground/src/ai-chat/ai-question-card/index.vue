<template>
  <div class="demo">
    <section>
      <h3>基础用法 · questions 数组，作答后 emit('submit', answers)</h3>
      <UAiQuestionCard :questions="questions" @submit="answers = $event" />
      <p class="tip">选项文案含 (推荐) 时自动加推荐徽标；multiple 为 true 该题变多选。</p>
    </section>

    <section>
      <h3>answers · 有值时切换为只读摘要（用于回放历史提问）</h3>
      <UAiQuestionCard :questions="questions" :answers="settledAnswers" />
    </section>

    <section>
      <h3>error · 提问中断（会话断连 / 用户取消）</h3>
      <UAiQuestionCard :questions="questions" error="会话连接中断，未能提交回答" />
    </section>
  </div>
</template>

<script lang="ts" setup>
import { type AskQuestionAnswer, type AskQuestionItem, UAiQuestionCard } from '@veltra/ai'
import { ref } from 'vue'

const questions: AskQuestionItem[] = [
  {
    header: '接入方式',
    question: '对话形态选哪种？',
    options: [
      { label: '独立组件自由拼装 (推荐)', description: '按需组合列表、输入栏与侧边面板' },
      { label: 'UAiChat 完整壳层', description: '内置状态机与布局' }
    ]
  },
  {
    header: '附加能力',
    question: '还要启用哪些控件？（可多选）',
    multiple: true,
    options: ['Token 用量明细', '右侧工具面板']
  }
]

const answers = ref<AskQuestionAnswer[]>()

const settledAnswers: AskQuestionAnswer[] = [
  { question: '对话形态选哪种？', answer: '独立组件自由拼装 (推荐)' },
  {
    question: '还要启用哪些控件？（可多选）',
    answer: 'Token 用量明细、右侧工具面板',
    answers: ['Token 用量明细', '右侧工具面板']
  }
]
</script>

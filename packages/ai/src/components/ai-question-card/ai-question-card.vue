<template>
  <div :class="cls.b" tabindex="-1" @keydown="onCardKeydown">
    <template v-if="answering">
      <div v-if="questions.length > 1" :class="cls.e('progress')">
        <span :class="cls.e('count')">{{ current + 1 }} / {{ questions.length }}</span>
        <span :class="cls.e('dots')">
          <button
            v-for="(_, i) in drafts"
            :key="i"
            type="button"
            :aria-label="`第 ${i + 1} 题`"
            :aria-current="i === current ? 'step' : undefined"
            :class="[
              cls.e('dot'),
              bem.is('current', i === current),
              bem.is('answered', isAnswered(i))
            ]"
            @click="goTo(i)"
          />
        </span>
      </div>

      <div :class="cls.e('q')">
        <span v-if="questions.length > 1" :class="cls.e('no')" aria-hidden="true">
          {{ current + 1 }}
        </span>
        <span v-if="currentQuestion?.header" :class="cls.e('tag')">
          {{ currentQuestion.header }}
        </span>
        <span>{{ currentQuestion?.question }}</span>
        <span v-if="currentIsMulti" :class="cls.e('mode')">多选</span>
      </div>

      <div
        v-if="normalizedOptions.length"
        :class="cls.e('options')"
        :role="currentIsMulti ? 'group' : 'radiogroup'"
      >
        <component
          :is="currentIsMulti ? 'div' : 'button'"
          v-for="(option, optIndex) in normalizedOptions"
          :key="`${optIndex}:${option.raw}`"
          :type="currentIsMulti ? undefined : 'button'"
          :role="currentIsMulti ? 'checkbox' : 'radio'"
          :tabindex="currentIsMulti ? 0 : undefined"
          :aria-checked="isOptionSelected(optIndex)"
          :class="[cls.e('opt'), bem.is('selected', isOptionSelected(optIndex))]"
          @click="pickOption(optIndex)"
          @keydown="currentIsMulti && onMultiOptKeydown($event, optIndex)"
        >
          <UCheckbox
            v-if="currentIsMulti"
            :model-value="isOptionSelected(optIndex)"
            size="small"
            tabindex="-1"
            @click.stop
            @update:model-value="pickOption(optIndex)"
          />
          <span
            v-else-if="optIndex < 9"
            :class="[cls.e('num'), bem.is('selected', isOptionSelected(optIndex))]"
            aria-hidden="true"
          >
            {{ optIndex + 1 }}
          </span>
          <span :class="cls.e('opt-body')">
            <span :class="cls.e('opt-title')">
              <span>{{ option.displayLabel }}</span>
              <span v-if="option.recommended" :class="cls.e('badge')">推荐</span>
            </span>
            <span v-if="option.description" :class="cls.e('opt-desc')">
              {{ option.description }}
            </span>
          </span>
        </component>
      </div>

      <div :class="[cls.e('custom'), bem.is('active', hasCustom)]">
        <UCheckbox
          v-if="normalizedOptions.length && currentIsMulti"
          :model-value="hasCustom"
          size="small"
          :disabled="!hasCustom"
          tabindex="-1"
          @click.stop
          @update:model-value="clearCustom"
        />
        <span
          v-else-if="normalizedOptions.length > 0 && normalizedOptions.length < 9"
          :class="[cls.e('num'), bem.is('selected', hasCustom)]"
          aria-hidden="true"
        >
          {{ normalizedOptions.length + 1 }}
        </span>
        <input
          ref="customInputRef"
          type="text"
          :class="cls.e('input')"
          :value="currentDraft?.custom ?? ''"
          :placeholder="currentQuestion?.placeholder ?? '自定义回答，按 Enter 确认…'"
          @compositionstart="isComposing = true"
          @compositionend="isComposing = false"
          @input="onCustomInput"
          @keydown="onInputKeydown"
        />
        <span v-if="hasCustom" :class="cls.e('enter-hint')" aria-hidden="true">↵</span>
      </div>

      <footer :class="cls.e('actions')">
        <UButton size="small" text @click="handleSkip">{{ locale.skip }}</UButton>
        <span :class="cls.e('actions-spacer')" />
        <UButton
          v-if="questions.length > 1"
          size="small"
          text
          :disabled="current === 0"
          @click="goTo(current - 1)"
        >
          上一个
        </UButton>
        <UButton
          v-if="current < questions.length - 1"
          size="small"
          type="primary"
          @click="goTo(current + 1)"
        >
          下一个
        </UButton>
        <UButton v-else size="small" type="primary" :disabled="!allAnswered" @click="handleSubmit">
          {{ locale.submit }}
        </UButton>
      </footer>
    </template>

    <template v-else-if="answers != null">
      <div :class="cls.e('head')">
        <UIcon :class="cls.e('head-icon')"><QuestionFilled /></UIcon>
        <span>
          {{ answers.length > 1 ? `已回答 ${answers.length} 个问题` : '已回答' }}
        </span>
      </div>
      <div v-for="(item, i) in answers" :key="i" :class="cls.e('result')">
        <div :class="cls.e('result-q')">
          <span v-if="answers.length > 1" :class="cls.e('result-no')" aria-hidden="true">
            {{ i + 1 }}
          </span>
          <span>{{ item.question }}</span>
        </div>
        <div :class="cls.e('result-a')">
          <span v-if="item.skipped" :class="cls.e('skipped')">已跳过</span>
          <template v-else-if="item.answer || item.answers?.length">
            {{ item.answer || item.answers?.join('、') }}
          </template>
          <span v-else :class="cls.e('skipped')">未作答</span>
        </div>
      </div>
    </template>

    <div v-else :class="cls.e('status')">{{ error }}</div>
  </div>
</template>

<script lang="ts" setup>
import './style'
import { UButton, UCheckbox, UIcon } from '@veltra/desktop'
import { QuestionFilled } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed, ref, useTemplateRef } from 'vue'

import type { AiQuestionCardEmits, AiQuestionCardProps } from '../../types'
import { useAiLocale } from '../_shared/di'
import { useQuestionForm } from './use-question-form'

defineOptions({ name: 'UAiQuestionCard' })

const { questionKey, questions, answers, error } = defineProps<AiQuestionCardProps>()

const emit = defineEmits<AiQuestionCardEmits>()

const cls = bem('ai-question-card')
const locale = useAiLocale()
const customInputRef = useTemplateRef<HTMLInputElement>('customInputRef')
const isComposing = ref(false)

/** 作答中：尚未提交、也没有失败文案 */
const answering = computed(() => answers == null && !error)

const {
  current,
  drafts,
  currentQuestion,
  currentIsMulti,
  currentDraft,
  hasCustom,
  normalizedOptions,
  isOptionSelected,
  isAnswered,
  allAnswered,
  goTo,
  pickOption,
  setCustomInput,
  clearCustom,
  handleSubmit,
  advanceOrSubmit,
  handleSkip
} = useQuestionForm({
  questionKey: () => questionKey,
  questions: () => questions,
  onSubmit: (result) => emit('submit', result)
})

const onMultiOptKeydown = (event: KeyboardEvent, optIndex: number) => {
  if (event.key !== ' ' && event.key !== 'Enter') return
  event.preventDefault()
  event.stopPropagation()
  pickOption(optIndex)
}

const onCustomInput = (event: Event) => {
  setCustomInput((event.target as HTMLInputElement).value)
}

const isConfirmEnter = (event: KeyboardEvent) =>
  event.key === 'Enter' && !event.shiftKey && !isComposing.value && !event.isComposing

const onInputKeydown = (event: KeyboardEvent) => {
  if (!isConfirmEnter(event)) return
  event.preventDefault()
  event.stopPropagation()
  if (isAnswered(current.value)) advanceOrSubmit()
}

/** 卡片快捷键：非输入聚焦时 1-9 选选项、Enter 前进/提交、←/→ 切题 */
const onCardKeydown = (event: KeyboardEvent) => {
  if (!answering.value) return
  const target = event.target as HTMLElement | null
  if (
    target &&
    (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
  ) {
    return
  }
  if (/^[1-9]$/.test(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const idx = Number(event.key) - 1
    const opts = normalizedOptions.value
    if (idx < opts.length) {
      event.preventDefault()
      pickOption(idx)
    } else if (idx === opts.length && opts.length > 0 && opts.length < 9) {
      event.preventDefault()
      customInputRef.value?.focus()
    }
    return
  }
  if (isConfirmEnter(event)) {
    if (isAnswered(current.value)) {
      event.preventDefault()
      advanceOrSubmit()
    }
    return
  }
  if (event.key === 'ArrowLeft') goTo(current.value - 1)
  else if (event.key === 'ArrowRight') goTo(current.value + 1)
}
</script>

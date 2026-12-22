import { computed, ref, toValue, watch, type MaybeRefOrGetter } from 'vue'

import type { AskQuestionAnswer, AskQuestionItem, AskQuestionOption } from '../../tools'

export interface NormalizedQuestionOption {
  raw: string
  displayLabel: string
  value: string
  description?: string
  recommended: boolean
}

export interface QuestionDraft {
  selectedIndices: number[]
  custom: string
}

const RECOMMENDED_PATTERN =
  /^(?:\(Recommended\)|\(推荐\)|（推荐）)\s*|\s*(?:\(Recommended\)|\(推荐\)|（推荐）)$/i

export function normalizeQuestionOption(opt: string | AskQuestionOption): NormalizedQuestionOption {
  const raw = typeof opt === 'string' ? opt : opt.label
  const trimmed = raw.trim()
  const clean = trimmed.replace(RECOMMENDED_PATTERN, '').trim()
  const recommended = clean !== trimmed
  const displayLabel = clean || trimmed
  return {
    raw,
    displayLabel,
    value: displayLabel || raw,
    description: typeof opt === 'string' ? undefined : opt.description,
    recommended
  }
}

export interface UseQuestionFormOptions {
  questionKey?: MaybeRefOrGetter<string | undefined>
  questions: MaybeRefOrGetter<AskQuestionItem[]>
  onSubmit: (answers: AskQuestionAnswer[]) => void
}

export function useQuestionForm(options: UseQuestionFormOptions) {
  const current = ref(0)
  const drafts = ref<QuestionDraft[]>([])

  /** 稳定签名：仅在提问标识或题目内容真实变化时重置草稿，避免父级数组重算清空草稿 */
  const signature = computed(() => {
    const list = toValue(options.questions)
    const key = toValue(options.questionKey)
    if (key !== undefined) return `key:${key}:${list.length}`
    return `json:${JSON.stringify(list)}`
  })

  watch(
    signature,
    () => {
      const list = toValue(options.questions)
      current.value = 0
      drafts.value = list.map(() => ({ selectedIndices: [], custom: '' }))
    },
    { immediate: true }
  )

  const currentQuestion = computed(() => toValue(options.questions)[current.value])
  const currentIsMulti = computed(() => Boolean(currentQuestion.value?.multiple))
  const currentDraft = computed(() => drafts.value[current.value])
  const hasCustom = computed(() => Boolean(currentDraft.value?.custom.trim()))
  const normalizedOptions = computed(() =>
    (currentQuestion.value?.options ?? []).map(normalizeQuestionOption)
  )

  const isOptionSelected = (optIndex: number): boolean =>
    currentDraft.value?.selectedIndices.includes(optIndex) ?? false

  const isAnswered = (index: number): boolean => {
    const draft = drafts.value[index]
    return Boolean(draft?.custom.trim() || draft?.selectedIndices.length)
  }

  const allAnswered = computed(() => {
    const list = toValue(options.questions)
    return list.length > 0 && list.every((_, i) => isAnswered(i))
  })

  const goTo = (index: number) => {
    const len = toValue(options.questions).length
    if (index >= 0 && index < len) current.value = index
  }

  /** 点选选项（按下标定位）：单选选中后若非最后一题自动跳转下一题；多选切换勾选且可与自定义输入共存 */
  const pickOption = (optIndex: number) => {
    const draft = currentDraft.value
    if (!draft) return
    if (optIndex < 0 || optIndex >= normalizedOptions.value.length) return

    if (currentIsMulti.value) {
      draft.selectedIndices = draft.selectedIndices.includes(optIndex)
        ? draft.selectedIndices.filter((idx) => idx !== optIndex)
        : [...draft.selectedIndices, optIndex]
      return
    }

    const next = draft.selectedIndices[0] === optIndex ? [] : [optIndex]
    draft.selectedIndices = next
    if (next.length) {
      draft.custom = ''
      if (current.value < toValue(options.questions).length - 1) {
        goTo(current.value + 1)
      }
    }
  }

  const setCustomInput = (value: string) => {
    const draft = currentDraft.value
    if (!draft) return
    draft.custom = value
    // 单选模式下仅当存在有效非空白自定义输入时才清空预设选项选中态
    if (!currentIsMulti.value && value.trim()) {
      draft.selectedIndices = []
    }
  }

  const clearCustom = (checked?: boolean) => {
    if (!checked && currentDraft.value) currentDraft.value.custom = ''
  }

  const handleSubmit = () => {
    const list = toValue(options.questions)
    const firstUnanswered = list.findIndex((_, i) => !isAnswered(i))
    if (firstUnanswered >= 0) {
      current.value = firstUnanswered
      return
    }

    const result: AskQuestionAnswer[] = list.map((item, i) => {
      const draft = drafts.value[i]
      const custom = draft?.custom.trim() || ''
      const opts = (item.options ?? []).map(normalizeQuestionOption)
      const pickedValues = (draft?.selectedIndices ?? [])
        .map((idx) => opts[idx]?.value)
        .filter((val): val is string => val !== undefined)

      if (item.multiple) {
        const picked = [...pickedValues]
        if (custom && !picked.includes(custom)) picked.push(custom)
        return { question: item.question, answer: picked.join('、'), answers: picked }
      }
      return { question: item.question, answer: custom || pickedValues[0] || '' }
    })
    options.onSubmit(result)
  }

  const advanceOrSubmit = () => {
    if (current.value < toValue(options.questions).length - 1) {
      goTo(current.value + 1)
    } else {
      handleSubmit()
    }
  }

  /** 跳过：整组提问都不作答，直接提交 */
  const handleSkip = () => {
    options.onSubmit(
      toValue(options.questions).map((item) => ({
        question: item.question,
        answer: '',
        skipped: true
      }))
    )
  }

  return {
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
  }
}

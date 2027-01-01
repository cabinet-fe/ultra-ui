import {
  computed,
  getCurrentScope,
  isReadonly,
  isRef,
  onScopeDispose,
  reactive,
  ref,
  toValue,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
  type Ref
} from 'vue'

import type { ChatModelOption } from '../providers'
import type { AskQuestionItem } from '../tools/ask-question/types'
import { CALL_TOOL_NAME, createDeferredMetaTools, resolveCallToolTarget } from './deferred-tools'
import {
  addTokenUsage,
  createAssistantMessage,
  createUserMessage,
  serializeResult,
  uid
} from './message-helpers'
import { isServerTransport, type ChatSessionTransport } from './session'
import type {
  ChatAssistantMessage,
  ChatAttachment,
  ChatInteraction,
  ChatInteractionRequest,
  ChatInteractionResolution,
  ChatJob,
  ChatMessage,
  ChatQueuedMessage,
  ChatReasoningPart,
  ChatTextPart,
  ChatTokenUsage,
  ChatTool,
  ChatToolCall,
  ChatToolMeta,
  ChatToolPart,
  ChatTransport,
  ChatUserMessage
} from './types'
import { createSessionRuntime } from './use-chat-session'

export interface UseChatOptions {
  /** 传输层（函数型 ChatTransport 或服务端 ChatSessionTransport） */
  transport: MaybeRefOrGetter<ChatTransport | ChatSessionTransport | undefined>
  /** 用户提供的工具定义或渲染元信息 */
  tools?: MaybeRefOrGetter<(ChatTool | ChatToolMeta)[] | undefined>
  /** 可选内置工具（同名时优先于 tools；由壳层按需注入，useChat 自身零 UI 依赖） */
  builtinTools?: MaybeRefOrGetter<ChatTool[] | undefined>
  /** 系统提示词 */
  systemPrompt?: MaybeRefOrGetter<string | undefined>
  /** 单次发送最大工具调用轮次，默认 10 */
  maxToolRounds?: MaybeRefOrGetter<number | undefined>
  /** 外部消息状态（传可写 Ref 双向绑定；传只读 Ref / getter / 数组则初始化并单向同步） */
  messages?: Ref<ChatMessage[]> | MaybeRefOrGetter<ChatMessage[] | undefined>
  /** 可选模型列表（未传时自动回落至 transport.models） */
  models?: MaybeRefOrGetter<ChatModelOption[] | undefined>
  /** 当前模型 id（传可写 Ref 双向绑定） */
  model?: Ref<string | undefined> | MaybeRefOrGetter<string | undefined>
  /** 当前推理等级（传可写 Ref 双向绑定） */
  reasoningLevel?: Ref<string | undefined> | MaybeRefOrGetter<string | undefined>
  onSend?: (message: ChatUserMessage) => void
  onFinish?: (message: ChatAssistantMessage) => void
  onError?: (error: Error) => void
  onToolCall?: (toolCall: ChatToolCall) => void
}

export interface UseChatReturn {
  messages: Ref<ChatMessage[]>
  models: ComputedRef<ChatModelOption[]>
  model: Ref<string | undefined>
  reasoningLevel: Ref<string | undefined>
  running: Ref<boolean>
  error: Ref<Error | null>
  queue: Ref<ChatQueuedMessage[]>
  jobs: Ref<ChatJob[]>
  tokenUsage: Ref<ChatTokenUsage | null>
  lastTurnUsage: Ref<ChatTokenUsage | null>
  lastRequestUsage: Ref<ChatTokenUsage | null>
  projections: Ref<Record<string, unknown>>
  title: Ref<string | null>
  pendingInteractions: Ref<ChatInteraction[]>
  questionCalls: Ref<Record<string, AskQuestionItem[]>>
  send: (content: string, attachments?: ChatAttachment[]) => void
  abort: () => void
  regenerate: (messageId?: string) => void
  editAndResend: (messageId: string, content: string, attachments?: ChatAttachment[]) => void
  clear: () => void
  respondInteraction: (id: string, ok: boolean, value?: unknown) => void
  respondToolCall: (toolCallId: string, approved: boolean) => void
  enqueue: (content: string, attachments?: ChatAttachment[], beforeId?: string) => ChatQueuedMessage
  startQueued: (id: string) => void
  removeQueued: (id: string) => ChatQueuedMessage | undefined
}

interface ToolExecutionBatch {
  parallel: boolean
  calls: ChatToolCall[]
}

function isWritableRef<T>(value: unknown): value is Ref<T> {
  return isRef(value) && !isReadonly(value)
}

/**
 * 解析 transport 入参。
 * ChatTransport 本身是接受 `(request, handlers)` 的函数，不能直接交给 Vue `toValue`
 * （否则会把传输函数当成 0 参 getter 立即执行）；仅把 0 参且未挂载 `models` 的函数视为 getter。
 */
function resolveTransport(
  source: MaybeRefOrGetter<ChatTransport | ChatSessionTransport | undefined>
): ChatTransport | ChatSessionTransport | undefined {
  if (isRef(source)) return source.value
  if (typeof source === 'function') {
    if (source.length > 0 || 'models' in source) {
      return source as ChatTransport
    }
    return (source as () => ChatTransport | ChatSessionTransport | undefined)()
  }
  return source
}

function resolveWritableRef<T>(
  source: Ref<T> | MaybeRefOrGetter<T | undefined> | undefined,
  fallback: T
): Ref<T> {
  if (isWritableRef<T>(source)) return source
  const initial = source !== undefined ? toValue(source) : undefined
  const state = ref(initial !== undefined ? initial : fallback) as Ref<T>
  if (source !== undefined && (isRef(source) || typeof source === 'function')) {
    watch(
      () => toValue(source),
      (val) => {
        if (val !== undefined) state.value = val
      }
    )
  }
  return state
}

function createAbortError(): Error {
  const error = new Error('Aborted')
  error.name = 'AbortError'
  return error
}

function sealAssistantReasoning(assistant: ChatAssistantMessage): void {
  const now = Date.now()
  for (const part of assistant.parts) {
    if (part.type === 'reasoning' && part.streaming) {
      part.streaming = false
      if (part.durationMs == null && part.startedAt != null) {
        part.durationMs = Math.max(0, now - part.startedAt)
      }
    }
  }
}

/** 按相邻连续 parallel: true 分组，保持非并行工具串行与结果确定性 */
function groupToolCallBatches(calls: ChatToolCall[], tools: ChatTool[]): ToolExecutionBatch[] {
  const toolMap = new Map(tools.map((t) => [t.name, t]))
  const batches: ToolExecutionBatch[] = []
  for (const call of calls) {
    const isParallel = Boolean(toolMap.get(call.name)?.parallel)
    const prev = batches[batches.length - 1]
    if (isParallel && prev?.parallel) {
      prev.calls.push(call)
    } else {
      batches.push({ parallel: isParallel, calls: [call] })
    }
  }
  return batches
}

/** 构造被省略历史工具输出的精简占位提示 */
function formatOmittedToolResult(call: ChatToolCall): string {
  const size = call.result?.length ?? 0
  return `[已省略工具 "${call.name}" 的历史输出（约 ${size} 字符）以节省上下文；如需最新结果请重新调用]`
}

/**
 * 浅克隆历史消息中标记为 `omitFromHistory` 的成功工具结果（不修改响应式消息列表）。
 * 仅作用于已完成的历史轮次，当前轮次工具循环仍可看到完整结果。
 */
function omitHistoryToolResults(history: ChatMessage[], allTools: ChatTool[]): ChatMessage[] {
  const omittedNames = new Set(allTools.filter((t) => t.omitFromHistory).map((t) => t.name))
  return history.map((msg) => {
    if (msg.role !== 'assistant') return msg
    let changed = false
    const nextParts = msg.parts.map((part) => {
      if (part.type !== 'tool') return part
      const call = part.toolCall
      if (
        call.status !== 'success' ||
        call.result === undefined ||
        (!call.omitFromHistory && !omittedNames.has(call.name))
      ) {
        return part
      }
      changed = true
      return { ...part, toolCall: { ...call, result: formatOmittedToolResult(call) } }
    })
    return changed ? { ...msg, parts: nextParts } : msg
  })
}

/**
 * 纯无头 AI 对话核心 composable：消息时间线、流式增量、混合并/串行工具编排、
 * 统一 Human-in-the-Loop 交互队列与双 transport（Client / Session）分流。
 */
export function useChat(options: UseChatOptions): UseChatReturn {
  const messages = resolveWritableRef<ChatMessage[]>(options.messages, [])
  const model = resolveWritableRef<string | undefined>(options.model, undefined)
  const reasoningLevel = resolveWritableRef<string | undefined>(options.reasoningLevel, undefined)

  /** 可选模型列表：显式 models 优先，缺省回落至 transport.models */
  const models = computed<ChatModelOption[]>(() => {
    const explicit = toValue(options.models)
    if (explicit?.length) return explicit
    const t = resolveTransport(options.transport)
    if (t && typeof t === 'function' && 'models' in t && Array.isArray(t.models)) {
      return t.models as ChatModelOption[]
    }
    return []
  })

  /** 是否正在生成中（含工具执行与多轮循环） */
  const running = ref(false)
  /** 最近一次错误（开启新一轮或清空时重置） */
  const error = ref<Error | null>(null)
  /** 待发送队列：会话进行中提交的新消息按序排队，收尾后先进先出自动接续 */
  const queue = ref<ChatQueuedMessage[]>([])
  /** 当前会话累计 token；从未收到 usage 时为 null */
  const tokenUsage = ref<ChatTokenUsage | null>(null)
  /** 最近一轮用户对话（含工具多轮请求）的 token；该轮无 usage 时为 null */
  const lastTurnUsage = ref<ChatTokenUsage | null>(null)
  /** 最近一次单次请求的 token（未跨轮累计），其 totalTokens 近似当前上下文占用 */
  const lastRequestUsage = ref<ChatTokenUsage | null>(null)
  /** session 下由 jobs/snapshot 整体替换；函数 transport 保持空数组 */
  const jobs = ref<ChatJob[]>([])
  const projections = ref<Record<string, unknown>>({})
  const title = ref<string | null>(null)
  /** 统一挂起交互队列（审批 / 提问 / 自定义；客户端与 Session 同构） */
  const pendingInteractions = ref<ChatInteraction[]>([])
  const questionCalls = ref<Record<string, AskQuestionItem[]>>({})

  const sessionRuntime = createSessionRuntime({
    messages,
    queue,
    jobs,
    tokenUsage,
    lastRequestUsage,
    projections,
    title,
    running,
    pendingInteractions,
    questionCalls,
    error,
    onFinish: options.onFinish,
    onError: options.onError
  })

  const session = (): ChatSessionTransport | null => {
    const t = resolveTransport(options.transport)
    return isServerTransport(t) ? t : null
  }

  let abortController: AbortController | null = null
  /** 客户端挂起交互响应器，key 为 interaction.id */
  const interactionResolvers = new Map<string, (res: ChatInteractionResolution) => void>()
  /** 当前会话是否自然完成（finish）；决定收尾后是否自动消耗队列 */
  let finishedNaturally = false
  /** startQueued 触发的中断需要在收尾后立即接续队首 */
  let resumeAfterAbort = false

  /** 按当前模型校正推理等级（无 levels 则清空；值不合法则落到默认/首项） */
  const syncReasoningForModel = (modelId: string | undefined) => {
    const option = models.value.find((m) => m.id === modelId)
    if (!option?.reasoningLevels?.length) {
      if (reasoningLevel.value !== undefined) {
        reasoningLevel.value = undefined
      }
      return
    }
    const levels = option.reasoningLevels
    if (reasoningLevel.value !== undefined && levels.some((l) => l.value === reasoningLevel.value))
      return
    reasoningLevel.value = option.defaultReasoningLevel ?? levels[0]?.value
  }

  watch(
    () => [models.value, model.value] as const,
    ([list, current]) => {
      if (!list.length) return
      if (!current || !list.some((m) => m.id === current)) {
        model.value = list[0]!.id
        return
      }
      syncReasoningForModel(current)
    },
    { immediate: true }
  )

  // session：open + fetchHistory 播种；更换或卸载时 disposer
  watch(
    () => resolveTransport(options.transport),
    (transport, _prev, onCleanup) => {
      if (!isServerTransport(transport)) return
      sessionRuntime.attach(transport, onCleanup)
    },
    { immediate: true }
  )

  watch(model, (modelId) => {
    const current = session()
    if (!sessionRuntime.opened || !current || !modelId) return
    const option = models.value.find((m) => m.id === modelId)
    if (!option) return
    void current.selectModel(option.providerId, modelId)
  })

  /** 合并内置工具与用户工具（同名内置优先，仅保留可执行 ChatTool） */
  const resolveActiveTools = (): ChatTool[] => {
    const builtins = toValue(options.builtinTools) ?? []
    const userTools = (toValue(options.tools) ?? []).filter(
      (t): t is ChatTool => typeof (t as ChatTool).execute === 'function'
    )
    if (!builtins.length) return userTools
    const builtinNames = new Set(builtins.map((t) => t.name))
    return [...builtins, ...userTools.filter((t) => !builtinNames.has(t.name))]
  }

  /** 将活跃工具拆分为顶层固定暴露工具与延迟工具（存在延迟工具时自动挂载固定元工具） */
  const partitionTools = (allTools: ChatTool[]) => {
    const deferredTools: ChatTool[] = []
    const eagerTools: ChatTool[] = []
    for (const tool of allTools) {
      if (tool.defer) deferredTools.push(tool)
      else eagerTools.push(tool)
    }
    const exposedTools = deferredTools.length
      ? [...eagerTools, ...createDeferredMetaTools(deferredTools)]
      : eagerTools
    return { exposedTools, deferredTools }
  }

  /** 向外部受控 ref 同步消息快照 */
  const snapshot = () => {
    messages.value = messages.value.slice()
  }

  /** 注册一条客户端挂起交互并等待响应或中止 */
  const requestInteraction = <TResult = unknown>(
    req: ChatInteractionRequest,
    signal: AbortSignal
  ): Promise<ChatInteractionResolution<TResult>> => {
    if (signal.aborted) return Promise.resolve({ ok: false })

    const id = req.id ?? uid()
    const interaction: ChatInteraction =
      req.kind === 'custom'
        ? {
            id,
            kind: 'custom',
            callId: req.callId,
            customKind: req.customKind,
            payload: req.payload
          }
        : req.kind === 'approval'
          ? { id, kind: 'approval', callId: req.callId, payload: req.payload }
          : { id, kind: 'question', callId: req.callId, payload: req.payload }

    pendingInteractions.value = [...pendingInteractions.value, interaction]

    return new Promise<ChatInteractionResolution<TResult>>((resolve) => {
      let settled = false
      const finish = (res: ChatInteractionResolution<TResult>) => {
        if (settled) return
        settled = true
        interactionResolvers.delete(id)
        signal.removeEventListener('abort', onAbort)
        pendingInteractions.value = pendingInteractions.value.filter((i) => i.id !== id)
        resolve(res)
      }
      const onAbort = () => finish({ ok: false })
      interactionResolvers.set(id, (res) => finish(res as ChatInteractionResolution<TResult>))
      signal.addEventListener('abort', onAbort, { once: true })
    })
  }

  const send = (content: string, attachments?: ChatAttachment[]) => {
    if (!content.trim() && !attachments?.length) return
    const current = session()
    if (current) {
      void current.send(content, attachments)
      return
    }
    enqueue(content, attachments)
  }

  const enqueue = (
    content: string,
    attachments?: ChatAttachment[],
    beforeId?: string
  ): ChatQueuedMessage => {
    const item: ChatQueuedMessage = { id: uid(), content, attachments }
    if (session()) return item
    const anchorIndex = beforeId ? queue.value.findIndex((q) => q.id === beforeId) : -1
    if (anchorIndex === -1) {
      queue.value.push(item)
    } else {
      queue.value.splice(anchorIndex, 0, item)
    }
    if (!running.value) drainQueue()
    return item
  }

  const drainQueue = () => {
    const next = queue.value.shift()
    if (next) startUserTurn(next.content, next.attachments)
  }

  const startQueued = (id: string) => {
    if (session()) return
    const item = removeQueued(id)
    if (!item) return

    if (!running.value) {
      startUserTurn(item.content, item.attachments)
      return
    }

    queue.value.unshift(item)
    resumeAfterAbort = true
    abort()
  }

  const removeQueued = (id: string): ChatQueuedMessage | undefined => {
    if (session()) return undefined
    const index = queue.value.findIndex((item) => item.id === id)
    if (index === -1) return undefined
    const [item] = queue.value.splice(index, 1)
    return item
  }

  const startUserTurn = (content: string, attachments?: ChatAttachment[]) => {
    const message = reactive<ChatUserMessage>(createUserMessage(content, attachments))
    messages.value.push(message)
    snapshot()
    options.onSend?.(message)

    void runConversation()
  }

  /** 将已中止轮次的助手消息与未落定工具调用统一收口为终态 */
  const settleAbortedAssistant = (assistant: ChatAssistantMessage, turnStartedAt: number) => {
    sealAssistantReasoning(assistant)
    assistant.status = 'aborted'
    assistant.durationMs = Math.max(0, Date.now() - turnStartedAt)
    for (const part of assistant.parts) {
      if (part.type !== 'tool') continue
      const call = part.toolCall
      if (
        call.status === 'streaming' ||
        call.status === 'pending' ||
        call.status === 'running' ||
        call.status === 'awaiting-confirm'
      ) {
        call.status = 'error'
        call.error = 'Aborted'
        if (call.startedAt != null && call.durationMs == null) {
          call.durationMs = Math.max(0, Date.now() - call.startedAt)
        }
      }
    }
  }

  /** 执行单个工具调用（含 call_tool 路由、审批确认门控与 abort 竞速） */
  const executeToolCall = async (
    toolCall: ChatToolCall,
    signal: AbortSignal,
    exposedTools: ChatTool[],
    deferredTools: ChatTool[]
  ): Promise<ChatTool | undefined> => {
    let tool = exposedTools.find((t) => t.name === toolCall.name)
    let parsedArgs: unknown

    if (!tool) {
      toolCall.status = 'error'
      toolCall.error = `未找到名为 "${toolCall.name}" 的工具`
      return
    }

    if (tool.name === CALL_TOOL_NAME && deferredTools.length > 0) {
      const resolved = resolveCallToolTarget(toolCall, deferredTools)
      if (!resolved.ok) {
        toolCall.status = 'error'
        toolCall.error = resolved.error
        return
      }
      tool = resolved.tool
      parsedArgs = resolved.args
    }

    if (tool.needsConfirm) {
      toolCall.status = 'awaiting-confirm'
      const res = await requestInteraction(
        {
          kind: 'approval',
          callId: toolCall.id,
          payload: { approvalId: toolCall.id, toolName: tool.name, callId: toolCall.id }
        },
        signal
      )

      if (signal.aborted) {
        toolCall.status = 'error'
        toolCall.error = 'Aborted'
        return
      }

      if (!res.ok) {
        toolCall.status = 'rejected'
        toolCall.error = `The user rejected the execution of tool "${tool.name}".`
        return
      }
    }

    if (signal.aborted) {
      toolCall.status = 'error'
      toolCall.error = 'Aborted'
      return
    }

    toolCall.status = 'running'
    const startedAt = Date.now()
    toolCall.startedAt = startedAt
    let onAbort: (() => void) | undefined

    try {
      const args = parsedArgs ?? (toolCall.arguments ? JSON.parse(toolCall.arguments) : {})
      const resultPromise = Promise.resolve(
        tool.execute(args, {
          toolCall,
          signal,
          requestInteraction: (req) => requestInteraction(req, signal)
        })
      )
      const abortPromise = new Promise<never>((_, reject) => {
        if (signal.aborted) {
          reject(createAbortError())
          return
        }
        onAbort = () => reject(createAbortError())
        signal.addEventListener('abort', onAbort, { once: true })
      })
      const result = await Promise.race([resultPromise, abortPromise])
      if (signal.aborted) throw createAbortError()
      toolCall.status = 'success'
      toolCall.result = serializeResult(result)
      if (tool.omitFromHistory) toolCall.omitFromHistory = true
      return tool
    } catch (err) {
      if (signal.aborted) {
        toolCall.status = 'error'
        toolCall.error = 'Aborted'
        return
      }
      toolCall.status = 'error'
      toolCall.error = err instanceof Error ? err.message : String(err)
      return
    } finally {
      toolCall.durationMs = Math.max(0, Date.now() - startedAt)
      if (onAbort) signal.removeEventListener('abort', onAbort)
    }
  }

  /** 对话主循环入口：一轮用户对话产出一条 ChatAssistantMessage，跨多轮工具持续追加 parts */
  const runConversation = async () => {
    const transport = resolveTransport(options.transport)
    if (typeof transport !== 'function') return

    running.value = true
    error.value = null
    finishedNaturally = false
    lastTurnUsage.value = null

    const controller = new AbortController()
    abortController = controller
    const turnStartedAt = Date.now()
    const assistant = reactive<ChatAssistantMessage>(createAssistantMessage([], 'streaming'))
    messages.value.push(assistant)
    snapshot()

    try {
      await runRound(controller, assistant, turnStartedAt, 0)
    } finally {
      running.value = false
      abortController = null
      snapshot()

      const shouldResume = finishedNaturally || resumeAfterAbort
      finishedNaturally = false
      resumeAfterAbort = false
      if (shouldResume) drainQueue()
    }
  }

  /** 单轮生成；存在工具调用时按 parallel/串行分组执行后递归进入下一轮 */
  const runRound = async (
    controller: AbortController,
    assistant: ChatAssistantMessage,
    turnStartedAt: number,
    depth: number
  ): Promise<void> => {
    const transport = resolveTransport(options.transport)
    if (typeof transport !== 'function') return
    const { signal } = controller
    const activeTools = resolveActiveTools()
    const { exposedTools: tools, deferredTools } = partitionTools(activeTools)
    const historyMessages = omitHistoryToolResults(messages.value.slice(0, -1), activeTools)
    const requestMessages =
      depth === 0
        ? historyMessages
        : [...historyMessages, messages.value[messages.value.length - 1]!]
    const roundToolCalls: ChatToolCall[] = []

    let requestError: Error | null = null

    try {
      await transport(
        {
          // 首轮排除当前空占位 assistant；后续工具轮保留当前 assistant 完整工具结果，仅省略历史轮次的大输出工具
          messages: requestMessages,
          systemPrompt: toValue(options.systemPrompt),
          tools,
          model: model.value,
          reasoningLevel: reasoningLevel.value,
          signal
        },
        {
          onReasoningDelta: (delta) => {
            if (!delta) return
            const lastPart = assistant.parts[assistant.parts.length - 1]
            if (lastPart?.type === 'reasoning' && lastPart.streaming) {
              lastPart.text += delta
            } else {
              assistant.parts.push(
                reactive<ChatReasoningPart>({
                  type: 'reasoning',
                  id: uid(),
                  text: delta,
                  streaming: true,
                  startedAt: Date.now()
                })
              )
            }
          },
          onTextDelta: (delta) => {
            if (!delta) return
            sealAssistantReasoning(assistant)
            const lastPart = assistant.parts[assistant.parts.length - 1]
            if (lastPart?.type === 'text') {
              lastPart.text += delta
            } else {
              assistant.parts.push(reactive<ChatTextPart>({ type: 'text', id: uid(), text: delta }))
            }
          },
          onToolCallDelta: (delta) => {
            sealAssistantReasoning(assistant)
            const existingPart = assistant.parts.find(
              (p): p is ChatToolPart => p.type === 'tool' && p.toolCall.id === delta.id
            )
            if (existingPart) {
              if (delta.name) existingPart.toolCall.name = delta.name
              if (delta.argumentsDelta) existingPart.toolCall.arguments += delta.argumentsDelta
            } else {
              const toolCall = reactive<ChatToolCall>({
                id: delta.id,
                name: delta.name ?? '',
                arguments: delta.argumentsDelta,
                status: 'streaming'
              })
              assistant.parts.push(reactive<ChatToolPart>({ type: 'tool', id: delta.id, toolCall }))
            }
          },
          onToolCall: (call) => {
            sealAssistantReasoning(assistant)
            const existingPart = assistant.parts.find(
              (p): p is ChatToolPart => p.type === 'tool' && p.toolCall.id === call.id
            )
            let toolCall: ChatToolCall
            if (existingPart) {
              toolCall = existingPart.toolCall
              toolCall.name = call.name
              toolCall.arguments = call.arguments
              toolCall.status = 'pending'
            } else {
              toolCall = reactive<ChatToolCall>({
                id: call.id,
                name: call.name,
                arguments: call.arguments,
                status: 'pending'
              })
              assistant.parts.push(reactive<ChatToolPart>({ type: 'tool', id: call.id, toolCall }))
            }
            roundToolCalls.push(toolCall)
            options.onToolCall?.(toolCall)
          },
          onUsage: (usage) => {
            lastRequestUsage.value = usage
            lastTurnUsage.value = lastTurnUsage.value
              ? addTokenUsage(lastTurnUsage.value, usage)
              : usage
            tokenUsage.value = tokenUsage.value ? addTokenUsage(tokenUsage.value, usage) : usage
          },
          onError: (err) => {
            requestError = err
          }
        }
      )
    } catch (err) {
      requestError = err instanceof Error ? err : new Error(String(err))
    }

    sealAssistantReasoning(assistant)

    if (signal.aborted) {
      settleAbortedAssistant(assistant, turnStartedAt)
      return
    }

    if (requestError) {
      assistant.status = 'error'
      assistant.error = requestError.message
      assistant.durationMs = Math.max(0, Date.now() - turnStartedAt)
      error.value = requestError
      options.onError?.(requestError)
      return
    }

    if (!roundToolCalls.length) {
      completeAsFinish(assistant, turnStartedAt)
      return
    }

    // 相邻 parallel: true 工具并行执行，普通工具串行执行；Promise 链避免 await-in-loop
    const executedTools = new Map<string, ChatTool>()
    const runSingleCall = async (call: ChatToolCall) => {
      const resolved = await executeToolCall(call, signal, tools, deferredTools)
      if (resolved) executedTools.set(call.id, resolved)
    }
    const batches = groupToolCallBatches(roundToolCalls, tools)
    await batches.reduce<Promise<void>>(
      (prev, batch) =>
        prev.then(async () => {
          if (signal.aborted) return
          if (batch.parallel && batch.calls.length > 1) {
            await Promise.all(batch.calls.map(runSingleCall))
          } else {
            await runSingleCall(batch.calls[0]!)
          }
        }),
      Promise.resolve()
    )
    snapshot()

    if (signal.aborted) {
      settleAbortedAssistant(assistant, turnStartedAt)
      return
    }

    // 终结工具执行成功：工具 UI 即最终答复，不再回灌模型生成文字
    const hitTerminal = roundToolCalls.some(
      (call) => call.status === 'success' && executedTools.get(call.id)?.terminal
    )
    if (hitTerminal) {
      completeAsFinish(assistant, turnStartedAt)
      return
    }

    const maxRounds = toValue(options.maxToolRounds) ?? 10
    if (depth + 1 >= maxRounds) {
      completeAsFinish(assistant, turnStartedAt)
      return
    }

    return runRound(controller, assistant, turnStartedAt, depth + 1)
  }

  /** 标记本轮对话自然完成（收尾后据此自动消耗待发送队列） */
  const completeAsFinish = (assistant: ChatAssistantMessage, turnStartedAt: number) => {
    assistant.status = 'done'
    assistant.durationMs = Math.max(0, Date.now() - turnStartedAt)
    finishedNaturally = true
    options.onFinish?.(assistant)
  }

  /** 中断当前生成，挂起的交互按取消处理 */
  const abort = () => {
    const current = session()
    if (current) {
      void current.cancel()
      return
    }
    abortController?.abort()
  }

  /** 统一响应挂起的交互（审批 / 提问 / 自定义），客户端与 Session 同构 */
  const respondInteraction = (id: string, ok: boolean, value?: unknown) => {
    const current = session()
    if (current) {
      void current.respond(id, ok, value)
      return
    }
    interactionResolvers.get(id)?.({ ok, value })
  }

  /** 便捷方法：按 toolCallId 响应审批类交互 */
  const respondToolCall = (toolCallId: string, approved: boolean) => {
    const hit = pendingInteractions.value.find(
      (i) => i.kind === 'approval' && i.callId === toolCallId
    )
    if (hit) {
      respondInteraction(hit.id, approved)
    }
  }

  /** 重新生成指定消息（支持传入用户或助手 messageId；缺省重新生成末轮） */
  const regenerate = (messageId?: string) => {
    if (session() || running.value) return

    const list = messages.value
    let targetUserIndex = -1

    if (messageId) {
      const idx = list.findIndex((m) => m.id === messageId)
      if (idx === -1) return
      if (list[idx]!.role === 'user') {
        targetUserIndex = idx
      } else {
        for (let i = idx - 1; i >= 0; i--) {
          if (list[i]?.role === 'user') {
            targetUserIndex = i
            break
          }
        }
      }
    } else {
      for (let i = list.length - 1; i >= 0; i--) {
        if (list[i]?.role === 'user') {
          targetUserIndex = i
          break
        }
      }
      if (targetUserIndex === list.length - 1) return
    }

    if (targetUserIndex === -1) return

    messages.value = list.slice(0, targetUserIndex + 1)
    void runConversation()
  }

  /** 编辑指定用户消息并截断其后历史重新发送 */
  const editAndResend = (messageId: string, content: string, attachments?: ChatAttachment[]) => {
    if (session() || running.value) return

    const list = messages.value
    const idx = list.findIndex((m) => m.id === messageId && m.role === 'user')
    if (idx === -1) return

    const existing = list[idx] as ChatUserMessage
    const nextAttachments = attachments !== undefined ? attachments : existing.attachments
    if (!content.trim() && !nextAttachments?.length) return

    const updated = reactive<ChatUserMessage>({
      ...existing,
      content,
      ...(nextAttachments?.length ? { attachments: nextAttachments } : { attachments: undefined })
    })

    messages.value = [...list.slice(0, idx), updated]
    options.onSend?.(updated)
    void runConversation()
  }

  /** 清空消息、待发送队列、错误与 token 统计，生成中则先中断 */
  const clear = () => {
    if (session()) {
      sessionRuntime.resetLocal()
      lastTurnUsage.value = null
      lastRequestUsage.value = null
      error.value = null
      return
    }
    abort()
    queue.value = []
    messages.value = []
    pendingInteractions.value = []
    tokenUsage.value = null
    lastTurnUsage.value = null
    lastRequestUsage.value = null
    error.value = null
  }

  // 作用域销毁时自动中断进行中的流与挂起交互
  if (getCurrentScope()) {
    onScopeDispose(() => abort())
  }

  return {
    messages,
    models,
    model,
    reasoningLevel,
    running,
    error,
    queue,
    jobs,
    tokenUsage,
    lastTurnUsage,
    lastRequestUsage,
    projections,
    title,
    pendingInteractions,
    questionCalls,
    send,
    abort,
    regenerate,
    editAndResend,
    clear,
    respondInteraction,
    respondToolCall,
    enqueue,
    startQueued,
    removeQueued
  }
}

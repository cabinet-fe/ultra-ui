/**
 * AI 服务商配置（OpenAI 兼容 chat/completions）。
 * 组件实例 prop 与全局配置（useConfig 的 ai 键）字段级合并后使用。
 */
export interface AiProviderConfig {
  /** OpenAI 兼容 chat/completions 的完整请求地址（语义同 @veltra/ai 的 endpoint） */
  url: string
  /** Bearer Token，缺省不带 Authorization 头 */
  apiKey?: string
  model: string
  /** 推理等级；缺省不写入请求体，提供时默认写 reasoning_effort */
  reasoningLevel?: string
  /** 是否流式返回，缺省 false（一次性返回完整文本） */
  stream?: boolean
}

/** 一次完整的工具调用（SSE 参数分片在内部累积完整后抛出） */
export interface AiToolCall {
  /** 调用 id（由模型生成） */
  id: string
  name: string
  /** 模型输出的原始 JSON 参数串 */
  arguments: string
}

export interface AiAttachment {
  name?: string
  mimeType?: string
  size?: number
  /** base64 data URL（图片附件使用） */
  dataUrl: string
  /** 非图片附件在本地提取的文本内容 */
  textContent?: string
}

/**
 * 请求侧消息的最小结构（内部消息模型转 wire 格式的入参形状）。
 * @veltra/ai 的 ChatMessage 满足该形状，可直接传入。
 */
export interface AiMessage {
  role: 'user' | 'assistant' | 'tool'
  content: string
  /** 用户消息附件（图片转 OpenAI image_url 内容分片，非图片附件转本地文本上下文） */
  attachments?: ReadonlyArray<AiAttachment>
  /** assistant 消息上的工具调用列表 */
  toolCalls?: ReadonlyArray<AiToolCall>
  /** assistant 消息上的思考过程文本（thinking 模式下多轮/工具调用回传必需） */
  reasoning?: string
  /** role 为 tool 时关联的工具调用 id */
  toolCallId?: string
}

/**
 * 请求侧工具定义的最小结构。
 * @veltra/ai 的 ChatTool 满足该形状，可直接传入。
 */
export interface AiTool {
  /** 工具名（传给模型，需唯一） */
  name: string
  description: string
  /** 参数 JSON Schema（原样传给模型） */
  parameters: Record<string, unknown>
}

/**
 * 一次模型请求的 token 用量。
 * 仅包含接口实际返回的字段；缓存类数字缺省为 undefined，不补 0。
 */
export interface AiTokenUsage {
  promptTokens: number
  completionTokens: number
  totalTokens: number
  /**
   * 缓存命中。
   * 来源：`prompt_tokens_details.cached_tokens` / `prompt_cache_hit_tokens` /
   * `cache_read_input_tokens` / `cached_tokens`。
   */
  cacheHitTokens?: number
  /**
   * 缓存未命中。
   * 来源：`prompt_cache_miss_tokens`；若无该字段但有命中与 prompt，则为 prompt − 命中。
   */
  cacheMissTokens?: number
  /** 写入缓存（Anthropic 风格 `cache_creation_input_tokens`），有才有 */
  cacheCreationTokens?: number
}

/** 工具调用的流式增量分片 */
export interface AiToolCallDelta {
  /** 调用 id（由模型生成） */
  id: string
  /** 当前已知的工具名（尚未完整时可选） */
  name?: string
  /** 本次分片新增的参数 JSON 片段 */
  argumentsDelta: string
}

/** OpenAI 兼容 SSE 流事件回调（请求错误由请求层统一处理，不经此抛出） */
export interface AiStreamHandlers {
  onTextDelta(delta: string): void
  onReasoningDelta?(delta: string): void
  /** 工具调用的流式增量分片（带 id 后实时推送） */
  onToolCallDelta?(delta: AiToolCallDelta): void
  /** 一次完整的工具调用（流式参数片段在内部累积完整后才抛出） */
  onToolCall?(call: AiToolCall): void
  /** 本次请求的 token 用量（流式末包）；接口未返回时不调用，不填 0 充数 */
  onUsage?(usage: AiTokenUsage): void
}

/** requestAiText 的入参：面向组件的单配置请求 */
export interface AiTextRequestOptions {
  config: AiProviderConfig
  /** 用户提示词（作为 user 消息） */
  prompt: string
  /** 系统提示词，存在时作为首条 system 消息 */
  systemPrompt?: string
  /** 中断信号；中断后不触发任何回调（静默） */
  signal?: AbortSignal
  /** 文本增量，仅流式时逐段触发 */
  onDelta?(delta: string): void
  /** 成功：流式为全部增量拼接，非流式为完整响应文本 */
  onSuccess?(text: string): void
  /** 失败：网络错误、非 2xx 响应、流中断 */
  onError?(error: Error): void
}

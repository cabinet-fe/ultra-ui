/**
 * 粒子球生命状态：决定形态与常态动画。
 * - idle：未工作，慢速运动，粒子聚拢不扩散
 * - thinking：思考中，粒子扩散拉开并快速运动，辉光铺满画布、呼吸加快
 * - speaking：输出中，跟着说话节拍脉冲
 * - tool-calling：工具调用进行中，粒子拼成 U 字形
 */
export type AiOrbStatus = 'idle' | 'thinking' | 'speaking' | 'tool-calling'

/**
 * 瞬时反应：播放约 1s 后自动回到 status 驱动的常态。
 * - happy：成功 / 回答完毕 —— 粒子向外绽放并提亮
 * - shock：惊讶 —— 粒子炸开、快速抖动
 * - frustrated：受挫（如工具调用失败）—— 高频抖动并熄暗
 */
export type AiOrbReaction = 'happy' | 'shock' | 'frustrated'

export interface AiOrbProps {
  /** 球体直径（px），默认 48 */
  size?: number
  /** 生命状态，默认 idle */
  status?: AiOrbStatus
  /** 是否可交互（缺省按是否绑定 @click 自动判定），可交互时附加按钮语义与键盘触发 */
  interactive?: boolean
  /** 可交互态的无障碍标签 */
  label?: string
}

export interface AiOrbEmits {
  /** 点击球体（球体同时会散开一圈再慢慢聚拢） */
  (e: 'click'): void
}

export interface AiOrbExposed {
  /** 播放一次瞬时反应（对应阶段性事件，如回答完毕 / 工具调用失败） */
  react: (reaction: AiOrbReaction) => void
}

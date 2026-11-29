<template>
  <div class="demo">
    <section>
      <h3>基础用法 · timestamp 默认在内容下方，color 切换圆点语义色</h3>
      <u-timeline>
        <u-timeline-item timestamp="2026-10-24 09:12" color="success">构建完成</u-timeline-item>
        <u-timeline-item timestamp="2026-10-24 10:05" color="primary">灰度发布中</u-timeline-item>
        <u-timeline-item timestamp="2026-10-24 11:15">等待全量切换</u-timeline-item>
      </u-timeline>
      <p class="tip">不传 color 即中性灰圆点；最后一个节点的尾线自动隐藏。</p>
    </section>

    <section>
      <h3>#dot · 用任意节点替换圆点</h3>
      <u-timeline>
        <u-timeline-item timestamp="14:02 提交" color="primary">
          <template #dot>
            <u-icon><Build /></u-icon>
          </template>
          提交发布申请
        </u-timeline-item>
        <u-timeline-item timestamp="14:45 审批" color="success">
          <template #dot>
            <u-icon><CircleCheckFilled /></u-icon>
          </template>
          审批通过
        </u-timeline-item>
      </u-timeline>
    </section>

    <section>
      <h3>timestamp-placement="top" · 时间戳移到内容上方，适合版本记录</h3>
      <u-timeline>
        <u-timeline-item timestamp="2026-11-12" timestamp-placement="top" color="primary">
          v2.5.0 · 交互与视觉打磨
        </u-timeline-item>
        <u-timeline-item timestamp="2026-10-28" timestamp-placement="top">
          v2.4.0 · 主题系统升级
        </u-timeline-item>
      </u-timeline>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UIcon, UTimeline, UTimelineItem } from '@veltra/desktop'
import { Build, CircleCheckFilled } from '@veltra/icons/normal'
</script>

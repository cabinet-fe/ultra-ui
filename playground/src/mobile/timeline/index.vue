<template>
  <div class="demo">
    <section>
      <h3>基础用法 · timestamp + 内容</h3>
      <UTimeline>
        <UTimelineItem timestamp="2026-10-01 09:30" color="primary">
          创建部署任务：frontend / release-v2.4.0
        </UTimelineItem>
        <UTimelineItem timestamp="2026-10-02 14:12">构建产物上传完成，共 36 个文件</UTimelineItem>
        <UTimelineItem timestamp="2026-10-04 08:00" color="success">
          发布完成，线上版本 v2.4.0
        </UTimelineItem>
      </UTimeline>
      <p class="tip">不传 color 为中性色节点；最后一个节点不渲染尾线。timestamp 默认在内容下方。</p>
    </section>

    <section>
      <h3>timestamp-placement="top" · 时间戳置顶</h3>
      <UTimeline>
        <UTimelineItem timestamp="2026-09-28 10:00" timestamp-placement="top" color="primary">
          需求评审通过，进入排期
        </UTimelineItem>
        <UTimelineItem timestamp="2026-10-03 09:00" timestamp-placement="top" color="success">
          测试通过，合入 dev 分支
        </UTimelineItem>
      </UTimeline>
    </section>

    <section>
      <h3>#dot · 自定义节点（隐藏默认圆点）</h3>
      <UTimeline>
        <UTimelineItem color="primary">
          <template #dot>🚀</template>
          流水线启动
        </UTimelineItem>
        <UTimelineItem color="danger">
          <template #dot>⚠️</template>
          健康检查超时，已自动回滚
        </UTimelineItem>
      </UTimeline>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UTimeline, UTimelineItem } from '@veltra/mobile'
</script>

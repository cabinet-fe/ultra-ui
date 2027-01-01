<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 单选，v-model 是用 / 串联的完整路径</h3>
      <u-cascade v-model="region" :data="regions" style="width: 320px" />
      <p class="tip">strict 为 true 时才只在叶子节点提交；默认点任意层级都会提交该层路径。</p>
    </section>

    <section>
      <h3>show-full-path="false" · 只提交并回显叶子节点的 value</h3>
      <u-cascade v-model="leaf" :data="regions" :show-full-path="false" style="width: 320px" />
      <p class="tip">showFullPath=false 只回显叶子节点 label，v-model 也只剩叶子 value。</p>
    </section>

    <section>
      <h3>multiple / filterable · 多选标签 + 关键字过滤</h3>
      <u-cascade v-model="areas" :data="regions" multiple filterable style="width: 360px" />
      <p class="tip">勾父节点会级联勾满全部子孙，v-model 收到每个命中节点的 value。</p>
    </section>

    <section>
      <h3>text · 回显值不在 data 中时展示兜底文案，不裸露编码</h3>
      <u-cascade v-model="removed" :data="regions" text="该地区已下线" style="width: 320px" />
      <p class="tip">选项被删掉的历史数据，末级未命中时整条路径回退成 text。</p>
    </section>

    <section>
      <h3>readonly / readonlyVisibilityLimit · 多选只读折叠，悬停 +N 查看全部</h3>
      <u-cascade
        :model-value="readonlyAreas"
        :data="regions"
        multiple
        readonly
        :readonly-visibility-limit="2"
        style="width: 360px"
      />
      <p class="tip">
        只读态默认展示全部标签；设置 readonly-visibility-limit 后超出部分折叠为 +N。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UCascade } from '@veltra/desktop'
import { shallowRef } from 'vue'

const regions = [
  {
    label: '广东省',
    value: 'guangdong',
    children: [
      {
        label: '深圳市',
        value: 'shenzhen',
        children: [
          { label: '南山区', value: 'nanshan' },
          { label: '福田区', value: 'futian' }
        ]
      },
      { label: '广州市', value: 'guangzhou', children: [{ label: '天河区', value: 'tianhe' }] }
    ]
  },
  {
    label: '浙江省',
    value: 'zhejiang',
    children: [
      { label: '杭州市', value: 'hangzhou', children: [{ label: '西湖区', value: 'xihu' }] }
    ]
  }
]

const region = shallowRef('guangdong/shenzhen/nanshan')
const leaf = shallowRef('nanshan')
const areas = shallowRef(['xihu'])
const removed = shallowRef('jiangsu/nanjing/xuanwu')
const readonlyAreas = shallowRef(['nanshan', 'futian', 'tianhe', 'xihu'])
</script>

<template>
  <div class="demo">
    <section>
      <h3>selectable · 点击单选，v-model:selected 绑 value</h3>
      <u-tree
        v-model:selected="selected"
        :data="menus"
        label-key="name"
        value-key="id"
        expand-all
        selectable
        style="height: 180px"
      />
      <p class="tip">选中值：{{ selected ?? '—' }}</p>
    </section>

    <section>
      <h3>checkable · 复选框多选，v-model:checked 绑 value 数组</h3>
      <u-tree
        v-model:checked="checked"
        :data="menus"
        label-key="name"
        value-key="id"
        expand-all
        checkable
        style="height: 180px"
      />
      <p class="tip">勾选父节点连带子孙；check-strictly 关掉上下联动，取消时只取消自身。</p>
    </section>

    <section>
      <h3>filter / disabled-node · ref 调 filter，父节点只作分组不可选</h3>
      <u-input
        placeholder="搜索节点"
        clearable
        style="width: 200px"
        @update:model-value="treeRef?.filter($event)"
      />
      <u-tree
        ref="treeRef"
        v-model:checked="checked"
        :data="menus"
        label-key="name"
        value-key="id"
        expand-all
        checkable
        :disabled-node="(_, node) => !!node.children?.length"
        style="height: 180px; margin-top: 8px"
      />
      <p class="tip">filter 只按 label-key 文本匹配；不要在 watchEffect 里调用（会死循环）。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { TreeExposed } from '@veltra/desktop'
import { UInput, UTree } from '@veltra/desktop'
import { shallowRef, useTemplateRef } from 'vue'

const menus = [
  { name: '系统管理', id: 'system', children: [{ name: '用户', id: 'user' }] },
  { name: '内容管理', id: 'content', children: [{ name: '文章', id: 'article' }] }
]

const selected = shallowRef<string>()
const checked = shallowRef<string[]>([])
const treeRef = useTemplateRef<TreeExposed>('treeRef')
</script>

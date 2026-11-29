<template>
  <div class="demo">
    <section>
      <h3>基础用法 · data 为树，value-key / label-key 对应节点字段</h3>
      <UTreeSelect
        v-model="dept"
        :data="orgs"
        value-key="id"
        label-key="name"
        placeholder="请选择单位"
      />
      <p class="tip">当前值：{{ dept || '未选择' }}（回显按 value-key 全树查找）</p>
    </section>

    <section>
      <h3>disabled-node · 传字段名取该字段真值禁用，传函数自定义</h3>
      <UTreeSelect
        v-model="dept"
        :data="orgs"
        value-key="id"
        label-key="name"
        disabled-node="lock"
      />
    </section>

    <section>
      <h3>filterable / expand-all · 本地搜索与默认展开</h3>
      <UTreeSelect v-model="dept" :data="orgs" value-key="id" label-key="name" filterable />
      <UTreeSelect v-model="dept" :data="orgs" value-key="id" label-key="name" expand-all />
    </section>

    <section>
      <h3>data 传函数 · 自动开启远程搜索，先以空串调用一次</h3>
      <UTreeSelect
        v-model="remote"
        :data="searchOrgs"
        value-key="id"
        label-key="name"
        placeholder="输入单位名"
      />
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UTreeSelect } from '@veltra/mobile'
import { shallowRef } from 'vue'

const orgs = [
  {
    id: '1',
    name: '长江镇人民政府',
    children: [
      { id: '11', name: '财政工作办公室', lock: 1 },
      { id: '12', name: '综合办' }
    ]
  },
  { id: '2', name: '系统级组织', lock: 1 }
]

const dept = shallowRef<string>('12')
const remote = shallowRef<string>()

/** 返回 Promise 的树数据即启用远程搜索 */
function searchOrgs(qs: string) {
  const hit = (name: string) => !qs || name.includes(qs)
  const matched = orgs
    .map((org) =>
      Object.assign({}, org, { children: (org.children ?? []).filter((c) => hit(c.name)) })
    )
    .filter((org) => hit(org.name) || org.children.length)
  return Promise.resolve(matched)
}
</script>

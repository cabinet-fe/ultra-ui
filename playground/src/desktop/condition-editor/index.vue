<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 绑定条件组，同组内相邻行可切 AND / OR</h3>
      <u-condition-editor v-model="expression" :fields="fields" />
    </section>

    <section>
      <h3>字段配置 · type 决定运算符与右侧控件，enumOptions 展开为下拉</h3>
      <u-condition-editor v-model="typedExpression" :fields="fields" :variables="variables" />
      <p class="tip">number 给大小比较、boolean 直接给是/否；值输入框打 @ 可引用 variables。</p>
    </section>

    <section>
      <h3>readonly · v-model 是纯 JSON，可直接交给 evaluateConditionExpression</h3>
      <u-condition-editor v-model="expression" :fields="fields" readonly />
      <p class="tip">对 { status: 'open', priority: 5 } 求值：{{ passed ? '通过' : '不通过' }}</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { ConditionExpression, ConditionField, VariableItem } from '@veltra/desktop'
import { UConditionEditor, evaluateConditionExpression } from '@veltra/desktop'
import { computed, shallowRef } from 'vue'

const fields: ConditionField[] = [
  { label: '状态', value: 'status', type: 'string' },
  { label: '优先级', value: 'priority', type: 'number' },
  { label: '已完成', value: 'completed', type: 'boolean' },
  {
    label: '类型',
    value: 'type',
    type: 'enum',
    enumOptions: [
      { label: '需求', value: 'requirement' },
      { label: '缺陷', value: 'bug' }
    ]
  }
]

const variables: VariableItem[] = [
  {
    label: '当前用户',
    value: 'currentUser',
    children: [
      { label: '姓名', value: 'currentUser.name' },
      { label: '角色', value: 'currentUser.role' }
    ]
  }
]

/** 条件组：group 里放 children，condition 节点形如 { field, operator, value: { kind: 'constant', value } } */
const expression = shallowRef<ConditionExpression>({
  type: 'group',
  connectors: ['and'],
  children: [
    {
      type: 'condition',
      field: 'status',
      operator: 'eq',
      value: { kind: 'constant', value: 'open' }
    },
    {
      type: 'condition',
      field: 'priority',
      operator: 'gt',
      value: { kind: 'constant', value: '3' }
    }
  ]
})

const typedExpression = shallowRef<ConditionExpression>({
  type: 'group',
  connectors: [],
  children: [
    {
      type: 'condition',
      field: 'completed',
      operator: 'is_false',
      value: { kind: 'constant', value: '' }
    }
  ]
})

const passed = computed(() =>
  evaluateConditionExpression(expression.value, {
    fields,
    data: { status: 'open', priority: 5, completed: false }
  })
)
</script>

<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 是对象数组，插槽的 item 就是当前行数据</h3>
      <u-group-input v-model="contacts" v-slot="{ item }" style="max-width: 480px">
        <u-input v-model="item.name" placeholder="姓名" />
        <u-input v-model="item.phone" placeholder="电话" />
      </u-group-input>
      <p class="tip">每行右侧是删除 / 新增按钮；行内控件直接绑 item 字段，无需手动增删数组。</p>
    </section>

    <section>
      <h3>item-style · 给每行套一层样式（内联 style 对象）</h3>
      <u-group-input
        v-model="headers"
        v-slot="{ item }"
        :item-style="{
          padding: '8px 12px',
          border: '1px solid var(--u-border-color)',
          borderRadius: 'var(--u-radius-default)'
        }"
        style="max-width: 480px"
      >
        <u-input v-model="item.key" placeholder="参数名" />
        <u-input v-model="item.value" placeholder="参数值" />
      </u-group-input>
    </section>

    <section>
      <h3>disabled / readonly</h3>
      <u-group-input v-model="contacts" v-slot="{ item }" disabled style="max-width: 480px">
        <u-input v-model="item.name" placeholder="姓名" />
        <u-input v-model="item.phone" placeholder="电话" />
      </u-group-input>
      <u-group-input v-model="contacts" readonly style="max-width: 480px" />
      <p class="tip">disabled 只禁用增删按钮；readonly 才把行退化成纯文本。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UGroupInput, UInput } from '@veltra/desktop'
import { shallowRef } from 'vue'

const contacts = shallowRef<Record<string, any>[]>([
  { name: '张三', phone: '13800000001' },
  { name: '李四', phone: '13800000002' }
])

/** 空数组 + 默认 creatable=true：显示「新增」入口 */
const headers = shallowRef<Record<string, any>[]>([])
</script>

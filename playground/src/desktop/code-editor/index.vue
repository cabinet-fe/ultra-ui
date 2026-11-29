<template>
  <div class="demo">
    <section>
      <h3>基础用法 · langs 多于一种时工具栏出现语言选择器，切换即高亮</h3>
      <u-code-editor v-model="code" :langs="['js', 'sql', 'json']" :default-lines="10" />
    </section>

    <section>
      <h3>default-lines · 自定义高度，readonly · 只读高亮</h3>
      <u-code-editor v-model="code" :langs="['js']" :default-lines="5" />
      <u-code-editor
        v-model="code"
        :langs="['js']"
        :default-lines="5"
        readonly
        style="margin-top: 8px"
      />
      <p class="tip">default-lines 只是最小高度，超出后编辑器内部滚动。</p>
    </section>

    <section>
      <h3>受控 v-model · 外部改写值会实时回写到编辑器正文</h3>
      <u-code-editor v-model="controlled" :langs="['json']" :default-lines="5" />
      <div class="row" style="margin-top: 8px">
        <u-button size="small" @click="controlled = format(controlled)">格式化</u-button>
        <u-button size="small" @click="controlled = '{}'">重置</u-button>
      </div>
      <p class="tip">v-model 只含正文（prefix / suffix 外壳不计入）；外部改写会实时回写编辑器。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, UCodeEditor } from '@veltra/desktop'
import { shallowRef } from 'vue'

const code = shallowRef(`function sum(a, b) {
  // 返回两数之和
  return a + b
}

const result = sum(1, 2)
console.log(result)
`)

const controlled = shallowRef('{"name":"ultra-ui","version":"1.0.0"}')

function format(value: string) {
  try {
    return JSON.stringify(JSON.parse(value), null, 2)
  } catch {
    return value
  }
}
</script>

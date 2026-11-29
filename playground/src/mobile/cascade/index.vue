<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 单选，v-model 为完整路径字符串</h3>
      <UCascade v-model="single" :data="areas" placeholder="请选择地区" />
      <p class="tip">路径以 / 拼接；show-full-path=false 时只提交叶子 value。</p>
    </section>

    <section>
      <h3>multiple · v-model 为 value 数组，确定后才回写</h3>
      <UCascade v-model="multiple" :data="areas" multiple :visibility-limit="2" />
      <p class="tip">勾父节点会连带整棵子树，v-model 里含父节点 value；超限折叠为 +N。</p>
    </section>

    <section>
      <h3>filterable + strict · 可搜索，且非叶子节点只能展开</h3>
      <UCascade v-model="searched" :data="areas" filterable strict placeholder="搜索地区" />
    </section>

    <section>
      <h3>嵌入 UFormItem 自动变行式</h3>
      <UFormItem label="所在地区">
        <UCascade v-model="formCity" :data="areas" placeholder="请选择" />
      </UFormItem>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UCascade, UFormItem } from '@veltra/mobile'
import { shallowRef } from 'vue'

const areas = [
  {
    label: '浙江省',
    value: '330000',
    children: [
      {
        label: '杭州市',
        value: '330100',
        children: [
          { label: '西湖区', value: '330106' },
          { label: '滨江区', value: '330108' }
        ]
      },
      { label: '宁波市', value: '330200', children: [{ label: '海曙区', value: '330203' }] }
    ]
  }
]

const single = shallowRef('330000/330100/330108')
const multiple = shallowRef<string[]>(['330106', '330203'])
const searched = shallowRef('')
const formCity = shallowRef('')
</script>

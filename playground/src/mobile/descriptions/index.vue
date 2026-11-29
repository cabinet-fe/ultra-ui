<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 单列键值对详情</h3>
      <UDescriptions title="订单信息">
        <UDescriptionsItem label="订单编号">VLT20261004001</UDescriptionsItem>
        <UDescriptionsItem label="下单时间">2026-10-04 10:23:45</UDescriptionsItem>
        <UDescriptionsItem label="收货地址">
          浙江省杭州市西湖区文三路 90 号东部软件园 5 号楼 3 层
        </UDescriptionsItem>
      </UDescriptions>
      <p class="tip">窄屏单列堆叠：键名在左、内容右对齐；移动端 column 不参与布局。</p>
    </section>

    <section>
      <h3>border · 带描边与键名底色</h3>
      <UDescriptions title="服务器详情" border>
        <UDescriptionsItem label="主机名">hz-prod-web-01</UDescriptionsItem>
        <UDescriptionsItem label="内网 IP">10.0.12.34</UDescriptionsItem>
        <UDescriptionsItem label="规格">8 核 16GB</UDescriptionsItem>
      </UDescriptions>
    </section>

    <section>
      <h3>layout="vertical" / size · 键名在上、密度档</h3>
      <UDescriptions title="任务详情" border layout="vertical" size="large">
        <UDescriptionsItem label="任务名">季度数据归档</UDescriptionsItem>
        <UDescriptionsItem label="状态">执行中（预计 10-05 08:00 完成）</UDescriptionsItem>
        <UDescriptionsItem label="备注">数据源为上月增量日志</UDescriptionsItem>
      </UDescriptions>
    </section>

    <section>
      <h3>v-for 数据驱动</h3>
      <UDescriptions title="环境变量">
        <UDescriptionsItem v-for="env of envs" :key="env.label" :label="env.label">
          {{ env.value }}
        </UDescriptionsItem>
      </UDescriptions>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UDescriptions, UDescriptionsItem } from '@veltra/mobile'

const envs = [
  { label: 'NODE_ENV', value: 'production' },
  { label: 'REGION', value: 'cn-hangzhou' },
  { label: 'BUILD_ID', value: '20261029.1' }
]
</script>

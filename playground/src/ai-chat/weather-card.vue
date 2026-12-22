<template>
  <div class="weather-card">
    <template v-if="result">
      <div class="weather-card__head">
        <div class="weather-card__place">
          <span class="weather-card__city">{{ result.city }}</span>
          <span v-if="result.region" class="weather-card__region">{{ result.region }}</span>
        </div>
        <span class="weather-card__emoji" aria-hidden="true">{{ weatherEmoji }}</span>
      </div>

      <div class="weather-card__temp">
        {{ result.temperature }}<span class="weather-card__unit">°C</span>
      </div>
      <div class="weather-card__desc">{{ result.weather }} · 体感 {{ result.feelsLike }}°</div>

      <div class="weather-card__meta">
        <span class="weather-card__chip">最高 {{ result.high }}°</span>
        <span class="weather-card__chip">最低 {{ result.low }}°</span>
        <span class="weather-card__chip">湿度 {{ result.humidity }}%</span>
        <span class="weather-card__chip">风速 {{ result.wind }}</span>
      </div>
    </template>

    <div v-else-if="isStopped" class="weather-card__tip">已停止查询天气</div>
    <div v-else-if="toolCall.status === 'error'" class="weather-card__tip">
      查询失败：{{ toolCall.error }}
    </div>
    <div v-else class="weather-card__tip weather-card__tip--loading">正在查询天气…</div>
  </div>
</template>

<script lang="ts" setup>
import { isToolAborted, type ChatToolRenderProps } from '@veltra/ai'
import { computed } from 'vue'

defineOptions({ name: 'WeatherCard' })

interface WeatherResult {
  city: string
  region?: string
  weather: string
  /** WMO 天气码 */
  code: number
  temperature: number
  feelsLike: number
  low: number
  high: number
  humidity: number
  wind: string
}

const { toolCall, result } = defineProps<ChatToolRenderProps<{ city: string }, WeatherResult>>()

const isStopped = computed(() => toolCall.status === 'rejected' || isToolAborted(toolCall))

/** WMO 天气码 → emoji */
function wmoEmoji(code: number): string {
  if (code === 0 || code === 1) return '☀️'
  if (code === 2) return '⛅'
  if (code === 3) return '☁️'
  if (code === 45 || code === 48) return '🌫️'
  if ((code >= 51 && code <= 57) || (code >= 80 && code <= 82)) return '🌦️'
  if ((code >= 61 && code <= 67) || code === 95 || code === 96 || code === 99) return '⛈️'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return '❄️'
  return '🌤️'
}

const weatherEmoji = computed(() => (result ? wmoEmoji(result.code) : '🌤️'))
</script>

<style scoped>
.weather-card {
  overflow: hidden;
  border-radius: var(--u-radius-large);
  padding: 14px 16px;
  background: linear-gradient(135deg, #3a7bd5 0%, #56a8f5 60%, #7cc3fb 100%);
  color: #fff;
}

.weather-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.weather-card__place {
  display: flex;
  align-items: center;
  gap: 8px;
}

.weather-card__city {
  font-size: 15px;
  font-weight: 600;
}

.weather-card__region {
  padding: 1px 8px;
  border-radius: 999px;
  background: rgb(255 255 255 / 20%);
  font-size: 12px;
}

.weather-card__emoji {
  font-size: 34px;
  line-height: 1;
  filter: drop-shadow(0 2px 6px rgb(0 0 0 / 15%));
}

.weather-card__temp {
  margin-top: 2px;
  font-size: 38px;
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.02em;
}

.weather-card__unit {
  margin-left: 2px;
  font-size: 18px;
  font-weight: 400;
}

.weather-card__desc {
  margin-top: 2px;
  font-size: 13px;
  opacity: 0.92;
}

.weather-card__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
}

.weather-card__chip {
  padding: 3px 10px;
  border-radius: 999px;
  background: rgb(255 255 255 / 16%);
  font-size: 12px;
}

.weather-card__tip {
  font-size: 13px;
  color: #fff;
}

.weather-card__tip--loading {
  display: inline-block;
  background: linear-gradient(
    100deg,
    rgb(255 255 255 / 60%) 35%,
    #fff 50%,
    rgb(255 255 255 / 60%) 65%
  );
  background-size: 200% 100%;
  background-clip: text;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: weather-card-shine 3.2s linear infinite;
}

@keyframes weather-card-shine {
  from {
    background-position: 100% 0;
  }
  to {
    background-position: -100% 0;
  }
}
</style>

<script setup lang="ts">
defineProps<{ summary: { state: string; expected: number | null; awarded: number }; pendingHint?: string }>()
</script>
<template>
  <view class="reward-summary">
    <template v-if="summary.state === 'awarded'">
      <text>实际获得 {{ summary.awarded }} 积分</text>
    </template>
    <template v-else-if="summary.expected != null && summary.state !== 'none'">
      <text>预计获得 {{ summary.expected }} 积分</text>
      <text v-if="pendingHint">{{ pendingHint }}</text>
    </template>
    <text v-else>本单无可发放积分。</text>
  </view>
</template>
<style scoped lang="scss">
.reward-summary { margin: 8px 0; line-height: 1.6; font-size: 14px; }
.reward-summary text { display: block; }
</style>

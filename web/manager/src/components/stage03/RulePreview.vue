<template>
  <section class="s03-rule-fact" aria-label="规则摘要及积分试算">
    <h3>规则摘要与试算</h3>
    <p v-if="result.summary">{{ result.summary }}</p>
    <div class="s03-form">
      <label v-if="rule.kind === 'use' || !signin"><span>{{ rule.kind === 'use' ? '示例可结清金额（元）' : '示例消费金额（元）' }}</span><InputNumber v-model="amount" :min="0" :precision="2" /></label>
      <label v-if="rule.kind === 'use'"><span>示例可用积分</span><InputNumber v-model="available" :min="0" :precision="0" /></label>
    </div>
    <p v-if="loading" class="s03-subtle">正在试算…</p>
    <Alert v-else-if="result.valid === false" type="warning">{{ result.error }}</Alert>
    <template v-else-if="result.valid">
      <p v-if="rule.kind === 'earn'">满足发放条件后，预计获得 <b>{{ result.quantity }}</b> 积分。</p>
      <template v-else><p>最多使用 <b>{{ result.maximum }}</b> 积分，抵扣 {{ yuan(result.discount) }}，微信应付 {{ yuan(result.cash) }}。</p><p v-if="result.unavailableReason">{{ result.unavailableReason }}</p></template>
    </template>
  </section>
</template>
<script>
import { service } from '../../services/foundation'
export default {
  props: { rule: { type: Object, required: true } },
  data: () => ({ amount: 100, available: 1000, result: {}, loading: false, request: 0 }),
  computed: { signin() { return this.rule.sourceKind === 'SIGNIN' || this.rule.sourceCode === 'SIGNIN' } },
  watch: {
    rule: { deep: true, handler() { this.preview() } },
    amount() { this.preview() },
    available() { this.preview() },
  },
  created() { this.preview() },
  beforeDestroy() { this.request++ },
  methods: {
    yuan: n => '¥' + (n / 100).toFixed(2),
    async preview() {
      const request = ++this.request
      this.loading = true
      try {
        const result = await service.stage03.preview({ rule: this.rule, amount: Math.round(Number(this.amount) * 100), available: this.available })
        if (request === this.request) this.result = result
      } catch (e) {
        if (request === this.request) this.result = { valid: false, error: e.message }
      } finally { if (request === this.request) this.loading = false }
    },
  },
}
</script>

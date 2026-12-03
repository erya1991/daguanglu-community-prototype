<template>
  <div class="s03-body" v-if="row">
    <dl class="s03-facts">
      <div v-for="f in fields" :key="f.key" :class="{ wide: f.key === 'reason' }"><dt>{{ f.label }}</dt><dd>{{ f.value }}</dd></div>
    </dl>
    <details v-if="references.length || rules.length">
      <summary>关联编号与规则</summary>
      <dl class="s03-facts"><div v-for="f in references" :key="f.key"><dt>{{ f.label }}</dt><dd>{{ f.value }}</dd></div></dl>
      <section v-for="key in rules" :key="key" class="s03-rule-fact">
        <h4>{{ ruleLabels[key] }}</h4><p>{{ row[key].name }} · V{{ row[key].version }}</p><p>{{ summary(row[key]) }}</p>
      </section>
    </details>
  </div>
</template>
<script>
import { details, ruleSummary } from '../../../../../prototype-shared/stage03/presentation'
const ruleLabels = { rule: '适用规则', useRule: '抵扣规则', earnRule: '获取规则' }
const primaryKeys = ['type', 'quantity', 'at', 'available', 'source', 'business', 'reason', 'points', 'discount', 'cash', 'state']
const referenceKeys = ['id', 'member', 'rewardId', 'originalLedger', 'refundId', 'payment', 'usedLedger', 'rewardLedger', 'returnedLedger']
export default {
  props: ['row'],
  data: () => ({ ruleLabels }),
  computed: {
    fields() {
      const display = { ...this.row, source: this.row.sourceName || this.row.source, type: this.row.displayType || this.row.type }
      return details(display).filter(f => primaryKeys.includes(f.key))
    },
    references() { return details(this.row).filter(f => referenceKeys.includes(f.key)) },
    rules() { return Object.keys(ruleLabels).filter(key => this.row[key]) },
  },
  methods: { summary: ruleSummary },
}
</script>

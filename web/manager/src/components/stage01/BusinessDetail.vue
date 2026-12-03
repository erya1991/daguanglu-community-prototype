<template>
  <div v-if="row" class="s1">
    <div class="s1-summary">
      <div><h2>{{ row._title }}</h2><p v-if="row._subtitle">{{ row._subtitle }}</p><span class="s1-muted">{{ idLabel }}：{{ row._id }}</span> <Tag>{{ row._status }}</Tag></div>
      <strong v-if="row._amount !== undefined" class="s1-money">{{ money(row._amount) }}</strong>
    </div>
    <p v-if="row._businessId && row._businessId !== row._id" class="s1-actions"><a @click="$emit('open', { table: row._businessTable, id: row._businessId })">原单编号：{{ row._businessId }}</a></p>
    <Tabs v-if="isWorkorder" :key="row._id" v-model="activeTab" :animated="false">
      <TabPane name="basic" label="基本信息">
        <section class="s1-detail-section"><h3>工单信息</h3><Fields :row="source" :ids="sourceFields" :table="table" :record-id="row._id"/><Fields :row="row" :ids="present(row, ['WO15','WO16','WO17','WO19','WO22','WO23'])" :table="table" :record-id="row._id"/></section>
        <section class="s1-detail-section"><h3>派工信息</h3><Fields :row="row" :ids="present(row, ['WO04','WO05','WO07','WO09'])" :table="table" :record-id="row._id"/><p v-if="!present(row, ['WO04','WO05','WO07','WO09']).length" class="s1-muted">暂无派工信息</p></section>
      </TabPane>
      <TabPane name="evaluation" label="居民评价"><p v-if="!evaluation.VA01" class="s1-muted">暂无评价</p><Fields v-else :row="evaluation" :ids="present(evaluation, ['VA01','VA02','VA03','VA04'])" :table="table" :record-id="row._id"/></TabPane>
    </Tabs>
    <template v-else>
      <section v-if="row.points" class="s1-detail-section s03-body">
        <h3>缴费与积分</h3>
        <div class="s03-counters">
          <div class="s03-counter">{{ row.PY17==='成功'?'账单结清金额':'本次可结清金额' }}<b>{{ money(row.PY04) }}</b></div>
          <div class="s03-counter">积分抵扣<b>{{ money(row.PY05) }}</b></div>
          <div class="s03-counter">{{ row.PY12==='成功'?'微信实付':'微信应付' }}<b>{{ money(row.PY12==='成功'?row.PY07:row.PY06) }}</b></div>
        </div>
        <p>核销 {{ row.PY17 }} · 积分{{ row.points.state }}</p>
        <template v-if="rewardSummary">
          <p v-if="rewardSummary.state === 'awarded'">{{ row.points.state === '已返还' ? '撤销前已获得' : '已实际获得' }} {{ rewardSummary.awarded }} 积分。</p>
          <p v-else-if="rewardSummary.state === 'expected' || rewardSummary.state === 'pending'"><template v-if="rewardSummary.expected !== null">预计获得 {{ rewardSummary.expected }} 积分。</template>待支付与账单核销成功后发放，当前尚未到账。</p>
          <p v-else>本次未发放缴费奖励积分。</p>
          <p v-if="row.points.state === '已返还'">本次已退回已用积分，原缴费奖励的扣回记录可查看关联流水。</p>
        </template>
        <details><summary>积分流水与规则依据</summary><PointFacts :row="row.points"/></details>
      </section>
      <section v-for="(section, i) in groups" :key="section[0]" class="s1-detail-section"><h3>{{ section[0] }}</h3><Fields :row="row" :ids="section[1]" :table="table" :record-id="row._id"/><Fields v-if="i === 0 && row.relation" :row="row.relation" :ids="['PK03','PK05','PK06','PK13','PK14']"/></section>
      <section v-if="row.businessSummary" class="s1-detail-section"><h3>原单信息</h3><Fields :row="row.businessSummary" :ids="Object.keys(row.businessSummary).filter(id => fields[id])"/></section>
      <section v-if="(row.relatedPayments || row.payments || []).length" class="s1-detail-section"><h3>缴费记录</h3><p v-for="payment in row.relatedPayments || row.payments" :key="payment._id"><a @click="$emit('open',{table:'payments',id:payment._id})">{{ payment.PY01 }}</a> · {{ payment.PY12 }} · 核销／登记：{{ payment.PY17 }}</p></section>
      <section v-if="row.relatedChecks && row.relatedChecks.length" class="s1-detail-section"><h3>核对信息</h3><Fields v-for="check in row.relatedChecks" :key="check._id" :row="check" :ids="['EX01','EX02','EX05','EX06','EX07','EX08','EX09','EX10']" table="checks" :record-id="check._id"/></section>
    </template>
  </div>
</template>
<script>
import Fields from './Fields.vue';
import PointFacts from '../stage03/Facts.vue';
import { detailSections, fieldById } from '../../../../../prototype-shared/stage01/ui.js';
export default {
  components: { Fields, PointFacts },
  props: { row: Object, table: String },
  data: () => ({ activeTab: 'basic', fields: fieldById }),
  watch: { 'row._id'() { this.activeTab = 'basic'; } },
  computed: {
    rewardSummary() { return this.row.points?.rewardSummary || null; },
    isWorkorder() { return ['workorders', 'reports'].includes(this.table); },
    source() { return this.row.report || this.row; },
    sourceFields() { return this.present(this.source, ['RP02','RP03','RP05','RP14','RP17', ...(this.row.WO22 ? [] : ['RP15']), ...(this.row.WO23 ? [] : ['RP16'])]); },
    evaluation() { return this.row.resolution || this.row; },
    groups() { return detailSections[this.table] || []; },
    idLabel() { return this.table === 'workorders' ? '工单编号' : this.table === 'reports' ? '上报编号' : '业务编号'; },
  },
  methods: {
    present(row, ids) { return ids.filter(id => row && row[id] !== undefined && row[id] !== null && row[id] !== '' && (!Array.isArray(row[id]) || row[id].length)); },
    money(n) { return '¥' + (Number(n) / 100).toFixed(2); },
  },
};
</script>

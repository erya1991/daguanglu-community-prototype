<template>
  <section aria-label="账户积分明细">
    <Alert v-if="error" type="error">{{ error }}</Alert>
    <header v-if="showSummary && account" class="s03-summary">
      <h2>{{ account.name }}</h2><p>{{ account.member }}</p>
      <div class="s03-counters"><div class="s03-counter">可用积分<b>{{ account.available }}</b></div></div>
    </header>
    <div class="s03-filters">
      <label v-if="!member"><span>居民 / Member 账号</span><Input v-model="keyword" clearable placeholder="居民姓名或Member账号" /></label>
      <label><span>变动类型</span><Select v-model="type" clearable placeholder="变动类型"><Option v-for="t in types" :key="t" :value="t">{{ t }}</Option></Select></label>
      <label><span>关联业务编号</span><Input v-model="business" clearable placeholder="关联业务编号" /></label>
      <label><span>发生日期</span><DatePicker v-model="dates" type="daterange" placeholder="开始日期 至 结束日期" @on-change="range = $event" /></label>
    </div>
    <Table :data="filtered" :columns="visibleColumns" :loading="loading">
      <template slot="quantity" slot-scope="{ row }">{{ row.quantity > 0 ? '+' : '' }}{{ row.quantity }}</template>
      <template slot="actions" slot-scope="{ row }"><div class="table-actions"><Button size="small" @click="selected = row.id">详情</Button></div></template>
    </Table>
    <Modal title="积分明细详情" :value="!!fact" :z-index="2800" width="720" :mask-closable="false" @on-cancel="selected = ''">
      <div v-if="fact" class="s03-body">
        <header class="s03-summary"><h3>{{ fact.name || (account && account.name) }} · {{ fact.member }}</h3></header>
        <Facts :row="fact" />
      </div>
      <div slot="footer" class="business-form-footer"><Button @click="selected = ''">关闭</Button></div>
    </Modal>
  </section>
</template>
<script>
import { service } from '../../services/foundation'
import { timeText } from '../../../../../prototype-shared/stage03/presentation'
import Facts from './Facts.vue'
export default {
  components: { Facts },
  props: { member: { type: String, default: '' }, showSummary: Boolean, initialBusiness: { type: String, default: '' } },
  data: () => ({
    account: null, ledger: [], error: '', loading: false, keyword: '', type: '', business: '', dates: [], range: [], selected: '', request: 0,
    types: ['获取', '使用', '扣回', '人工调整'],
    columns: [
      { title: '类型', key: 'typeText', minWidth: 115 },
      { title: '积分数量', slot: 'quantity', width: 100 },
      { title: '变更后可用', key: 'available', width: 110 },
      { title: '来源', key: 'displaySource', minWidth: 110 },
      { title: '发生时间', key: 'atText', minWidth: 165 },
      { title: '操作', slot: 'actions', width: 80 },
    ],
  }),
  computed: {
    visibleColumns() { return this.member ? this.columns : [{ title: '居民', key: 'name', minWidth: 100 }, { title: 'Member账号', key: 'member', minWidth: 130 }, ...this.columns] },
    filtered() {
      return this.ledger.filter(r => (!this.type || (r.group || r.type) === this.type) &&
        (!this.keyword || [r.name, r.member].join(' ').includes(this.keyword.trim())) &&
        (!this.business || (r.business || '').includes(this.business)) &&
        (!this.range[0] || timeText(r.at).slice(0, 10) >= this.range[0]) &&
        (!this.range[1] || timeText(r.at).slice(0, 10) <= this.range[1]))
    },
    fact() { return this.ledger.find(r => r.id === this.selected) },
  },
  watch: {
    member() { this.reset(); this.load() },
    initialBusiness(value) { this.business = value; this.type = '' },
  },
  created() { this.reset(); this.load(); this.off = service.onChange(this.load) },
  beforeDestroy() { this.request++; this.off?.() },
  methods: {
    reset() { this.keyword = ''; this.type = ''; this.business = this.initialBusiness; this.dates = []; this.range = []; this.selected = '' },
    async load() {
      const request = ++this.request
      this.loading = true
      try {
        const [account, ledger] = await Promise.all([
          this.member ? service.stage03.record('accounts', this.member) : Promise.resolve(null),
          service.stage03.query('ledger', this.member ? { member: this.member } : {}),
        ])
        if (request !== this.request) return
        this.account = account
        this.ledger = ledger.map(r => ({ ...r, atText: timeText(r.at), displaySource: r.sourceName || r.source, typeText: r.displayType || r.type }))
        this.error = ''
      } catch (e) {
        if (request === this.request) { this.error = e.message; this.account = null; this.ledger = [] }
      } finally { if (request === this.request) this.loading = false }
    },
  },
}
</script>

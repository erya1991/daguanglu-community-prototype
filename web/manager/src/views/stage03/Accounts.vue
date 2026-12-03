<template>
  <section class="s03" aria-label="积分账户">
    <Alert v-if="error" type="error">{{ error }}</Alert>
    <Tabs v-model="pageTab"><TabPane label="积分账户" name="accounts" /><TabPane label="全部积分明细" name="ledger" /></Tabs>
    <AccountLedger v-if="pageTab === 'ledger'" />
    <div v-else>
    <div class="s03-filters">
      <label
        ><span>居民 / Member 账号</span
        ><Input v-model="filters.keyword" placeholder="居民姓名或Member账号" clearable /></label
      ><label
        ><span>关联社区</span
        ><Select v-model="filters.community" clearable placeholder="关联社区"
          ><Option v-for="c in options.communities" :key="c.value" :value="c.value">{{
            c.label
          }}</Option></Select
        ></label
      ><label
        ><span>最低可用积分</span
        ><InputNumber v-model="filters.minimum" placeholder="最低可用积分" /></label
      ><label
        ><span>最高可用积分</span
        ><InputNumber v-model="filters.maximum" placeholder="最高可用积分" /></label
      >
      <div><Button type="primary" @click="load">查询</Button></div>
    </div>
    <Table :data="rows" :columns="columns" :loading="loading"
      ><template slot="actions" slot-scope="{ row }"
        ><div class="table-actions"><Button @click="open(row.id)">查看账户</Button><Button @click="ledgerMember = row.id">积分明细</Button><Button v-if="options.canMaintainRules" @click="startAdjustment(row.id)">人工调整</Button></div></template
      ></Table
    >
    </div>
    <Drawer
      class-name="s03-drawer"
      :value="!!detail"
      title="积分账户详情"
      width="850"
      @on-close="detail = null"
      ><div v-if="detail" class="s03-body">
        <header class="s03-summary">
          <h2>{{ detail.name }}</h2>
          <p>{{ detail.member }} · {{ detail.communities.join('、') }}</p>
          <div class="s03-counters">
            <div v-for="c in counters.slice(0, 1)" :key="c[0]" class="s03-counter">
              {{ c[1] }}<b>{{ detail[c[0]] }}</b>
            </div>
          </div>
          <dl class="s03-facts">
            <div v-for="c in counters.slice(1)" :key="c[0]">
              <dt>{{ c[1] }}</dt>
              <dd>{{ detail[c[0]] }}</dd>
            </div>
            <div class="wide" v-if="detail.houses.length">
              <dt>关联房屋</dt>
              <dd>{{ detail.houses.join('、') }}</dd>
            </div>
            <div>
              <dt>最近变更</dt>
              <dd>{{ time(detail.updatedAt) }}</dd>
            </div>
          </dl>
        </header>
        <AccountLedger :key="detail.id" :member="detail.id" />
        <div class="business-form-footer"><Button @click="detail = null">关闭</Button></div>
      </div></Drawer
    >
    <Drawer class-name="s03-drawer" :value="!!ledgerMember" title="积分明细" width="850" @on-close="ledgerMember = ''"><div v-if="ledgerMember" class="s03-body"><AccountLedger :key="ledgerMember" :member="ledgerMember" show-summary /><div class="business-form-footer"><Button @click="ledgerMember = ''">关闭</Button></div></div></Drawer>
    <Modal class-name="s03-adjust" :z-index="2700" v-model="adjusting" title="人工积分调整" :mask-closable="false"
      ><Alert v-if="adjustError" type="error">{{ adjustError }}</Alert
      ><Form label-position="top"
        ><FormItem label="调整对象">{{ adjustmentAccount && adjustmentAccount.name }} · {{ adjustmentAccount && adjustmentAccount.member }}</FormItem
        ><FormItem label="当前可用积分">{{ adjustmentAccount && adjustmentAccount.available }}</FormItem
        ><FormItem label="调整方向" required
          ><RadioGroup v-model="adjust.direction"
            ><Radio label="increase">增加</Radio><Radio label="decrease">减少</Radio></RadioGroup
          ></FormItem
        ><FormItem label="调整积分数" required
          ><InputNumber v-model="adjust.quantity" :min="1" :precision="0" /></FormItem
        ><FormItem label="调整原因" required><Input v-model="adjust.reason" type="textarea" /></FormItem
        ></Form>
      <div class="business-form-footer" slot="footer">
        <Button :disabled="saving" @click="adjusting = false">取消</Button
        ><Button type="primary" :loading="saving" @click="submit">确定</Button>
      </div></Modal
    >
  </section>
</template>
<script>
import { service } from '../../services/foundation'
import { timeText } from '../../../../../prototype-shared/stage03/presentation'
import AccountLedger from '../../components/stage03/AccountLedger.vue'
export default {
  components: { AccountLedger },
  data: () => ({
    rows: [],
    options: { communities: [] },
    filters: { keyword: '', community: '', minimum: null, maximum: null },
    error: '',
    loading: false,
    detail: null,
    ledgerMember: '',
    adjustmentAccount: null,
    pageTab: 'accounts',
    adjusting: false,
    adjust: {},
    adjustError: '',
    saving: false,
    operation: '',
    counters: [
      ['available', '可用积分'],
      ['earned', '累计获取'],
      ['used', '累计使用'],
      ['returned', '累计退回已用积分'],
      ['recovered', '累计扣回'],
    ],
    columns: [
      { title: '居民', key: 'name', minWidth: 130 },
      { title: 'Member账号', key: 'member', minWidth: 140 },
      { title: '可用积分', key: 'available' },
      { title: '最近变更', key: 'updatedText', minWidth: 180 },
      { title: '操作', slot: 'actions', width: 245 },
    ],
  }),
  created() {
    this.load()
    this.off = service.onChange(this.load)
  },
  beforeDestroy() {
    this.off?.()
  },
  methods: {
    time: timeText,
    async startAdjustment(member) {
      try {
        this.adjustmentAccount = await service.stage03.record('accounts', member)
        this.adjustError = ''
        this.adjust = { direction:'increase', quantity:1, reason:'' }
        this.operation = 'adjust-' + Date.now()
        this.adjusting = true
      } catch(e) { this.error = e.message }
    },
    async load() {
      this.loading = true
      try {
        this.options = await service.stage03.options()
        this.rows = (await service.stage03.query('accounts', this.filters)).map(row => ({...row, updatedText:timeText(row.updatedAt)}))
        this.error = ''
        if (this.detail) await this.open(this.detail.id)
        if (this.adjusting && this.adjustmentAccount) this.adjustmentAccount = await service.stage03.record('accounts', this.adjustmentAccount.id)
      } catch (e) {
        this.error = e.message
        this.rows = []
        this.detail = null
        this.ledgerMember = ''
        this.adjusting = false
      } finally {
        this.loading = false
      }
    },
    async open(id) {
      try {
        this.detail = await service.stage03.record('accounts', id)
      } catch (e) {
        this.error = e.message
      }
    },
    async submit() {
      this.saving = true
      try {
        await service.stage03.command('adjust', {
          direction: this.adjust.direction,
          quantity: this.adjust.quantity,
          reason: this.adjust.reason,
          member: this.adjustmentAccount.id,
          operation: this.operation,
        })
        this.adjusting = false
        await this.load()
      } catch (e) {
        this.adjustError = e.message
      } finally {
        this.saving = false
      }
    },
  },
}
</script>

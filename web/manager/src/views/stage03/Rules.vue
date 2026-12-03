<template>
  <section class="s03" aria-label="积分规则">
    <Alert v-if="error" type="error">{{ error }}</Alert
    ><div v-if="allowed"
      ><div class="s03-toolbar"><Button type="primary" @click="edit()">{{ kind === 'earn' ? '新增获取规则' : '新增抵扣规则' }}</Button></div>
      <Tabs v-model="kind"
        ><TabPane label="获取规则" name="earn" /><TabPane label="抵扣规则" name="use"
      /></Tabs>
      <div class="s03-filters">
        <label><span>来源 / 规则名称</span><Input v-model="keyword" placeholder="来源或规则名称" clearable /></label
        ><label
          ><span>{{ kind === 'earn' ? '积分来源' : '抵扣业务' }}</span
          ><Select v-model="source" clearable :placeholder="kind === 'earn' ? '积分来源' : '抵扣业务'"
            ><Option v-for="v in sourceOptions" :key="v.value" :value="v.value">{{ v.label }}</Option></Select
          ></label
        ><label
          ><span>启用状态</span
          ><Select v-model="enabled" clearable placeholder="启用状态"
            ><Option value="yes">已启用</Option><Option value="no">未启用</Option></Select
          ></label
        >
      </div>
      <Table :columns="visibleColumns" :data="filtered" :loading="loading"
        ><template slot="summary" slot-scope="{ row }"
          >{{ row.unconfigured ? '未配置' : summary(row) }}
          <p v-if="row.configurationError" class="s03-subtle">{{ row.configurationError }}</p>
</template
        ><template slot="status" slot-scope="{ row }"
          ><Tag :color="row.enabled ? 'green' : 'default'">{{
            row.unconfigured ? '未配置' : row.enabled ? '已启用' : '未启用'
          }}</Tag></template
        ><template slot="version" slot-scope="{ row }"><Button v-if="!row.unconfigured" type="text" class="rule-version" @click="openHistory(row)">V{{ row.version }}</Button><span v-else>—</span></template
        ><template slot="actions" slot-scope="{ row }"
          ><div class="table-actions">
            <Button v-if="!row.unconfigured" size="small" @click="showDetails(row)">查看详情</Button>
            <Button size="small" :disabled="row.kind === 'earn' && !!row.configurationError" @click="edit(row)">{{ row.unconfigured ? '配置' : '更新版本' }}</Button
            ><Button v-if="!row.unconfigured" size="small" @click="toggle(row)">{{ row.enabled ? '停用' : '启用' }}</Button>
          </div></template
        ></Table
      ></div
    >
    <Drawer
      class-name="s03-drawer"
      :value="editing"
      :title="form.id ? '更新规则版本' : form.kind === 'earn' ? '配置获取规则' : '新增抵扣规则'"
      width="620"
      :mask-closable="false"
      @on-close="editing = false"
      ><div v-if="editing" class="s03-body">
        <Alert v-if="formError" type="error">{{ formError }}</Alert
        ><Form label-position="top" class="s03-form"
          ><FormItem label="规则名称" required class="wide"><Input v-model="form.name" /></FormItem
          ><FormItem :label="form.kind === 'earn' ? '积分来源' : '抵扣业务'" :required="!sourceLocked">
            <p v-if="sourceLocked" class="s03-readonly">{{ formConfig ? formConfig.name : form.sourceName || form.source }}</p>
            <Select v-else v-model="form.sourceCode" @on-change="selectSource" placeholder="选择已配置业务">
              <Option v-for="config in formConfigs" :key="config.code" :value="config.code" :disabled="form.kind === 'earn' && !!config.configurationError">{{ config.name }}</Option>
            </Select>
          </FormItem>
          <template v-if="formConfig"><FormItem :label="form.kind === 'earn' ? '来源编码' : '业务编码'"><p class="s03-readonly">{{ formConfig.code }}</p></FormItem><FormItem v-if="form.kind === 'earn'" label="业务触发条件" class="wide"><p class="s03-readonly">{{ formConfig.trigger }}</p></FormItem></template>
          <template v-if="form.kind === 'earn'"
            ><FormItem label="发放方式" :required="formMethods.length > 1" class="wide">
              <p v-if="formMethods.length === 1" class="s03-readonly">{{ methodName(formMethods[0]) }}</p>
              <RadioGroup v-else v-model="form.method"><Radio v-for="method in formMethods" :key="method" :label="method">{{ methodName(method) }}</Radio></RadioGroup>
            </FormItem
            ><FormItem v-if="form.method === 'fixed'" label="固定奖励积分" required
              ><InputNumber v-model="form.fixed" :min="1" :precision="0" /></FormItem
            ><template v-else
              ><FormItem label="消费金额单位（元）" required
                ><InputNumber v-model="form.unitYuan" :min="0.01" :precision="2" /></FormItem
              ><FormItem label="对应奖励积分" required
                ><InputNumber v-model="form.points" :min="1" :precision="0" /></FormItem></template
            ><FormItem v-if="form.sourceCode !== 'SIGNIN'" label="最低有效消费金额（元）"
              ><InputNumber v-model="form.minimumAmountYuan" :min="0" :precision="2" /></FormItem
            ><FormItem v-if="form.sourceCode !== 'SIGNIN'" label="单笔最大奖励积分"
              ><InputNumber v-model="form.cap" :min="1" :precision="0" /></FormItem
          ></template>
          <template v-else
            ><FormItem label="兑换积分数量" required
              ><InputNumber v-model="form.exchangePoints" :min="1" :precision="0" /></FormItem
            ><FormItem label="兑换人民币金额（元）" required
              ><InputNumber v-model="form.exchangeYuan" :min="0.01" :precision="2" /></FormItem
            ><FormItem label="每笔抵扣比例上限（%）" required
              ><InputNumber v-model="form.percent" :min="0.01" :max="99.99" :precision="2" /></FormItem
            ><FormItem label="每笔抵扣金额上限（元）"
              ><InputNumber v-model="form.amountCapYuan" :min="0.01" :precision="2" /></FormItem
            ><FormItem label="最低使用积分"
              ><InputNumber v-model="form.minimumPoints" :min="1" :precision="0" /></FormItem
            ></template
          >
          <FormItem label="启用状态"><Checkbox v-model="form.enabled">启用本规则</Checkbox></FormItem
          ><FormItem label="版本说明" :required="!!form.id && !!originalEnabled" class="wide"
            ><Input v-model="form.note" type="textarea" /></FormItem
        ></Form>
        <Alert v-if="formConfig && formConfig.configurationError" type="warning">{{ formConfig.configurationError }}</Alert>
        <RulePreview :rule="editPreviewRule" />
        <div class="business-form-footer">
          <Button :disabled="saving" @click="editing = false">取消</Button
          ><Button type="primary" :loading="saving" @click="save">确定</Button>
        </div>
      </div></Drawer
    >
    <Drawer title="积分规则详情" class-name="s03-drawer" :value="!!viewRule" width="700" @on-close="viewRule = null">
      <div v-if="viewRule" class="s03-body">
        <header class="s03-summary"><h2>{{ viewRule.name }}</h2><Tag :color="viewRule.enabled ? 'green' : 'default'">{{ viewRule.enabled ? '已启用' : '未启用' }}</Tag> V{{ viewRule.version }}<p>{{ summary(viewRule) }}</p></header>
        <dl class="s03-facts"><div v-for="field in detailFields" :key="field.label" :class="{ wide: field.wide }"><dt>{{ field.label }}</dt><dd>{{ field.value }}</dd></div></dl>
        <RulePreview :rule="viewRule" />
        <div class="business-form-footer"><Button @click="viewRule = null">关闭</Button></div>
      </div>
    </Drawer>
    <Modal :z-index="2700" title="规则版本" :value="!!history" width="1040" :mask-closable="false" @on-cancel="history = null">
      <div v-if="history" class="s03-body">
        <Select v-if="historyRules.length > 1" :value="history.id" @on-change="selectHistory"><Option v-for="r in historyRules" :key="r.id" :value="r.id">{{ r.name }} · {{ r.id }}</Option></Select>
        <header class="s03-summary"><h2>{{ history.name }}</h2><Tag :color="history.enabled ? 'green' : 'default'">{{ history.enabled ? '启用' : '停用' }}</Tag> 当前 V{{ history.version }}<p>{{ summary(history) }}</p></header>
        <Table :columns="historyColumns" :data="versionRows">
          <template slot="version" slot-scope="{ row }">V{{ row.version }}<span v-if="row.version === history.version">（当前）</span></template>
          <template slot="status" slot-scope="{ row }"><Tag :color="row.version === history.version && history.enabled ? 'green' : 'default'">{{ row.version === history.version && history.enabled ? '启用' : '停用' }}</Tag></template>
          <template slot="summary" slot-scope="{ row }">{{ summary(row) }}</template>
          <template slot="period" slot-scope="{ row }"><p>生效：{{ time(row.effectiveAt) }}</p><p>停用：{{ time(row.disabledAt) }}</p></template>
          <template slot="changed" slot-scope="{ row }">{{ row.operator }}<br />{{ time(row.updatedAt) }}</template>
          <template slot="changes" slot-scope="{ row }">{{ changes(row) }}</template>
        </Table>
      </div>
      <div slot="footer" class="business-form-footer"><Button @click="history = null">关闭</Button></div>
    </Modal>
  </section>
</template>
<script>
import { service } from '../../services/foundation'
import RulePreview from '../../components/stage03/RulePreview.vue'
import { ruleSummary, timeText } from '../../../../../prototype-shared/stage03/presentation'
export default {
  components: { RulePreview },
  data: () => ({
    kind: 'earn',
    rows: [],
    options: { sourceConfigs: [], deductionConfigs: [] },
    allowed: false,
    keyword: '',
    source: '',
    enabled: '',
    loading: false,
    error: '',
    editing: false,
    form: {},
    formError: '',
    saving: false,
    history: null,
    historyRules: [],
    sourceLocked: false,
    generatedName: '',
    viewRule: null,
    originalEnabled: false,
    historyColumns: [
      { title: '版本', slot: 'version', width: 110 },
      { title: '状态', slot: 'status', width: 85 },
      { title: '规则摘要', slot: 'summary', minWidth: 240 },
      { title: '生效 / 停用时间', slot: 'period', minWidth: 190 },
      { title: '更新人 / 时间', slot: 'changed', minWidth: 165 },
      { title: '变更内容', slot: 'changes', minWidth: 220 },
      { title: '版本说明', key: 'note', minWidth: 160 },
    ],
    columns: [
      { title: '规则名称', key: 'name', minWidth: 150 },
      { title: '业务来源', key: 'source', width: 110 },
      { title: '规则摘要', slot: 'summary', minWidth: 230 },
      { title: '状态', slot: 'status', width: 100 },
      { title: '版本', slot: 'version', width: 90 },
      { title: '最近修改', key: 'updatedText', minWidth: 170 },
      { title: '操作', slot: 'actions', width: 245 },
    ],
  }),
  computed: {
    editPreviewRule() { return this.ruleData() },
    versionRows() { return (this.history?.history || []).slice().reverse() },
    ruleSourceConfigs() { return this.options.sourceConfigs.filter(s => s.connected || this.rows.some(r => r.kind === 'earn' && r.sourceCode === s.code)) },
    sourceOptions() { return (this.kind === 'earn' ? this.ruleSourceConfigs : this.options.deductionConfigs).map(config => ({ value: config.code, label: config.name })) },
    formConfigs() { return this.form.kind === 'earn' ? this.options.sourceConfigs : this.options.deductionConfigs },
    formConfig() { return this.formConfigs.find(config => config.code === this.form.sourceCode) },
    formMethods() { return this.formConfig?.methods || [] },
    visibleColumns() { return this.kind === 'earn' ? [{ title: '积分来源', key: 'sourceName', minWidth: 130 }, ...this.columns.filter(c => !['name', 'source'].includes(c.key))] : this.columns.map(c => c.key === 'source' ? { ...c, title: '抵扣业务', key: 'sourceName', minWidth: 130, width: undefined } : c) },
    earnRows() {
      return this.ruleSourceConfigs.map(config => {
        const rule = this.latestRule('earn', config.code)
        return rule ? { ...rule, sourceName: config.name, configurationError: config.configurationError } : { kind: 'earn', sourceCode: config.code, sourceName: config.name, name: '', unconfigured: true, version: '—', updatedText: '—' }
      })
    },
    filtered() {
      return (this.kind === 'earn' ? this.earnRows : this.rows.filter(r => r.kind === 'use').map(r => ({ ...r, configurationError: this.options.deductionConfigs.find(config => config.code === r.sourceCode)?.configurationError }))).filter(r =>
        (!this.keyword || [r.name, r.sourceName, r.source].join(' ').includes(this.keyword)) &&
        (!this.source || r.sourceCode === this.source) && (!this.enabled || (this.enabled === 'yes' ? r.enabled : !r.enabled)))
    },
    detailFields() {
      const r = this.viewRule
      if (!r) return []
      const fields = [
        { label: '规则编号', value: r.id },
        { label: r.kind === 'earn' ? '积分来源' : '抵扣业务', value: r.sourceName || r.source },
      ]
      if (r.kind === 'earn') {
        fields.push({ label: '发放方式', value: this.methodName(r.method) })
        if (r.method === 'fixed') fields.push({ label: '固定奖励积分', value: r.fixed })
        else fields.push({ label: '消费金额单位', value: this.yuan(r.unit) }, { label: '对应奖励积分', value: r.points })
        if (r.sourceCode !== 'SIGNIN') fields.push({ label: '最低有效消费金额', value: r.minimumAmount ? this.yuan(r.minimumAmount) : '无门槛' }, { label: '单笔最大奖励积分', value: r.cap || '不限' })
      } else fields.push(
        { label: '兑换积分数量', value: r.exchangePoints }, { label: '兑换金额', value: this.yuan(r.exchangeValue) },
        { label: '每笔抵扣比例上限', value: r.percent + '%' }, { label: '每笔抵扣金额上限', value: r.amountCap ? this.yuan(r.amountCap) : '不限' },
        { label: '最低使用积分', value: r.minimumPoints || '无门槛' })
      fields.push({ label: '更新人', value: r.operator }, { label: '更新时间', value: this.time(r.updatedAt) }, { label: '版本说明', value: r.note || '首次配置', wide: true })
      return fields
    },
  },
  watch: {
    kind(){this.source=''}
  },
  created() {
    this.load()
    this.off = service.onChange(this.load)
  },
  beforeDestroy() {
    this.off?.()
  },
  methods: {
    time: timeText,
    changes(r) {
      const prev = this.history.history.find((x) => x.version === r.version - 1)
      if (!prev) return '首次配置'
      const fields = {
        name: '名称',
        method: '奖励方式',
        fixed: '固定奖励',
        unit: '消费金额（分）',
        points: '对应积分',
        minimumAmount: '最低消费（分）',
        cap: '奖励上限',
        exchangePoints: '兑换积分',
        exchangeValue: '兑换价值（分）',
        percent: '抵扣比例',
        minimumPoints: '最低使用积分',
        amountCap: '抵扣金额上限（分）',
      }
      const val = (v) =>
        v === true
          ? '启用'
          : v === false
            ? '停用'
            : v === 'fixed'
              ? '固定'
              : v === 'ratio'
                ? '比例'
                : (v ?? '未配置')
      return (
        Object.keys(fields)
          .filter((k) => prev[k] !== r[k])
          .map((k) => fields[k] + '：' + val(prev[k]) + ' → ' + val(r[k]))
          .join('；') || '规则参数未变化'
      )
    },
    summary: ruleSummary,
    yuan: (n) => '¥' + (n / 100).toFixed(2),
    async load() {
      this.loading = true
      try {
        this.options = await service.stage03.options()
        this.allowed = this.options.canMaintainRules
        this.rows = (await service.stage03.query('rules')).map(row => ({...row, updatedText:timeText(row.updatedAt)}))
        if(this.history){this.historyRules=this.rows.filter(r=>this.historyRules.some(h=>h.id===r.id));this.history=this.rows.find(r=>r.id===this.history.id)||null}
        if (this.viewRule) this.viewRule = this.latestRule(this.viewRule.kind, this.viewRule.sourceCode) || null
        this.error = ''
      } catch (e) {
        this.rows = []
        this.allowed = false
        this.editing = false
        this.history = null
        this.viewRule = null
        this.error = e.message
      } finally {
        this.loading = false
      }
    },
    methodName(value){return value==='fixed'?'固定积分':'按金额比例'},
    latestRule(kind, code) { return this.rows.filter(r => r.kind === kind && r.sourceCode === code).sort((a, b) => Number(b.enabled) - Number(a.enabled) || (b.updatedAt || '').localeCompare(a.updatedAt || '') || b.version - a.version)[0] },
    showDetails(row) { this.viewRule = this.latestRule(row.kind, row.sourceCode) || row },
    openHistory(row) { this.historyRules = this.rows.filter(r => r.kind === row.kind && r.sourceCode === row.sourceCode); this.history = row },
    selectHistory(id){this.history=this.historyRules.find(r=>r.id===id)},
    ruleData(){const {community, ...form} = this.form; return {...form,unit:Math.round(this.form.unitYuan*100),minimumAmount:Math.round((this.form.minimumAmountYuan||0)*100),exchangeValue:Math.round(this.form.exchangeYuan*100),amountCap:Math.round((this.form.amountCapYuan||0)*100)}},
    selectSource() {
      const config = this.formConfig
      if (!config) return
      const name = config.name + (this.form.kind === 'earn' ? '积分' : '积分抵扣')
      if (!this.form.name || this.form.name === this.generatedName) this.form.name = name
      this.generatedName = name
      this.form.source = config.name
      if (this.form.kind === 'earn' && !config.methods.includes(this.form.method)) this.form.method = config.methods[0]
    },
    edit(r) {
      this.sourceLocked = !!r
      this.generatedName = ''
      const form = r && !r.unconfigured ? JSON.parse(JSON.stringify(r)) : {
        kind: this.kind, name: '', source: '', sourceCode: r?.sourceCode || '',
        method: 'ratio', fixed: 5, unit: 100, points: 1, minimumAmount: 0, cap: null,
        exchangePoints: 100, exchangeValue: 100, percent: 20, minimumPoints: 100, amountCap: null, enabled: false, note: '',
      }
      this.form = {
        ...form,
        unitYuan: (form.unit || 100) / 100,
        minimumAmountYuan: form.minimumAmount ? form.minimumAmount / 100 : null,
        exchangeYuan: (form.exchangeValue || 100) / 100,
        amountCapYuan: form.amountCap ? form.amountCap / 100 : null,
        note: '',
        cap: form.cap || null,
      }
      this.selectSource()
      this.originalEnabled = !!r?.enabled
      this.formError = ''
      this.editing = true
    },
    async save() {
      this.saving = true
      try {
        const data = this.ruleData()
        await service.stage03.command('rule.save', { data })
        this.editing = false
        await this.load()
      } catch (e) {
        this.formError = e.message
      } finally {
        this.saving = false
      }
    },
    toggle(r) {
      this.$Modal.confirm({
        title: r.enabled ? '停用规则' : '启用规则',
        content: '此操作影响新业务匹配，已锁定规则的历史业务保持原版本。',
        onOk: async () => {
          try {
            await service.stage03.command('rule.toggle', { id: r.id, enabled: !r.enabled })
            await this.load()
          } catch (e) {
            this.error = e.message
          }
        },
      })
    },
  },
}
</script>

<style scoped>
.rule-version.ivu-btn { color: #1766bf; }
.rule-version.ivu-btn:hover { color: #0d4e96; }
</style>

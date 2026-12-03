<template>
  <section class="s03" aria-label="积分业务配置">
    <Alert v-if="error" type="error">{{ error }}</Alert>
    <div v-if="allowed">
      <Tabs v-model="kind"><TabPane label="获取来源" name="earn" /><TabPane label="抵扣业务" name="use" /></Tabs>
      <div class="s03-toolbar"><Button type="primary" @click="edit()">{{ kind === 'earn' ? '新增获取来源' : '新增抵扣业务' }}</Button></div>
      <div class="s03-filters">
        <label><span>{{ itemLabel }}编码 / 名称</span><Input v-model="keyword" clearable :placeholder="itemLabel + '编码或名称'" /></label>
      </div>
      <Table :data="filtered" :columns="columns" :loading="loading">
        <template slot="integration">接口查询</template>
        <template slot="methods" slot-scope="{ row }">{{ methodText(row.methods) }}</template>
        <template slot="actions" slot-scope="{ row }"><div class="table-actions"><Button @click="detail = row">查看详情</Button><Button @click="edit(row)">编辑</Button></div></template>
      </Table>
    </div>
    <Modal v-model="editing" class-name="s03-adjust" :mask-closable="false" :title="(originalCode ? '编辑' : '新增') + (kind === 'earn' ? '获取来源' : '抵扣业务')">
      <Alert v-if="formError" type="error">{{ formError }}</Alert>
      <Form label-position="top">
        <FormItem :label="itemLabel + '编码'"><p class="s03-readonly">{{ originalCode || '保存后自动生成' }}</p></FormItem>
        <FormItem :label="itemLabel + '名称'" required><Input v-model="form.name" /></FormItem>
        <FormItem label="对应业务" required><Input v-model="form.business" /></FormItem>
        <FormItem v-if="kind === 'earn'" label="接入方式"><p class="s03-readonly">接口查询</p></FormItem>
        <FormItem label="API 接口地址" required><Input v-model="form.apiPath" :placeholder="kind === 'earn' ? '填写接口查询地址' : '填写抵扣业务接口地址'" /></FormItem>
        <FormItem :label="itemLabel + '说明'"><Input v-model="form.description" type="textarea" /></FormItem>
        <dl v-if="originalCode && kind === 'earn'" class="s03-facts"><div><dt>计算方式</dt><dd>{{ methodText(form.methods) }}</dd></div><div class="wide"><dt>业务触发条件</dt><dd>{{ form.trigger || '—' }}</dd></div></dl>
      </Form>
      <div slot="footer" class="business-form-footer"><Button :disabled="saving" @click="editing = false">取消</Button><Button type="primary" :loading="saving" @click="save">确定</Button></div>
    </Modal>
    <Drawer class-name="s03-drawer" :value="!!detail" :title="kind === 'earn' ? '获取来源详情' : '抵扣业务详情'" width="620" @on-close="detail = null">
      <div v-if="detail" class="s03-body">
        <header class="s03-summary"><h2>{{ detail.name }}</h2><p>{{ detail.code }}</p></header>
        <Alert v-if="detail.configurationError" type="error">{{ detail.configurationError }}</Alert>
        <dl class="s03-facts">
          <div><dt>对应业务</dt><dd>{{ detail.business }}</dd></div>
          <div v-if="kind === 'earn'"><dt>接入方式</dt><dd>接口查询</dd></div>
          <div class="wide"><dt>API 接口地址</dt><dd>{{ detail.apiPath }}</dd></div>
          <div v-if="kind === 'earn'" class="wide"><dt>触发条件</dt><dd>{{ detail.trigger || '—' }}</dd></div>
          <div v-if="kind === 'earn'" class="wide"><dt>支持的计算方式</dt><dd>{{ methodText(detail.methods) }}</dd></div>
          <div class="wide"><dt>{{ itemLabel }}说明</dt><dd>{{ detail.description || '—' }}</dd></div>
          <div class="wide"><dt>最近修改时间</dt><dd>{{ time(detail.updatedAt) }}</dd></div>
        </dl>
        <div class="business-form-footer"><Button @click="detail = null">关闭</Button></div>
      </div>
    </Drawer>
  </section>
</template>
<script>
import { service } from '../../services/foundation'
import { timeText } from '../../../../../prototype-shared/stage03/presentation'
export default {
  data: () => ({
    kind: 'earn', rows: [], allowed: false, loading: false, error: '', keyword: '', editing: false,
    form: {}, originalCode: '', formError: '', saving: false, detail: null, request: 0,
  }),
  computed: {
    itemLabel() { return this.kind === 'earn' ? '来源' : '业务' },
    configTable() { return this.kind === 'earn' ? 'sourceConfigs' : 'deductionConfigs' },
    columns() {
      return [
        { title: this.itemLabel + '编码', key: 'code', minWidth: 110 },
        { title: this.itemLabel + '名称', key: 'name', minWidth: 130 },
        { title: '对应业务', key: 'business', minWidth: 130 },
        ...(this.kind === 'earn' ? [
          { title: '接入方式', slot: 'integration', width: 100 },
          { title: 'API 接口地址', key: 'apiPath', minWidth: 230 },
          { title: '计算方式', slot: 'methods', minWidth: 140 },
        ] : [{ title: 'API 接口地址', key: 'apiPath', minWidth: 230 }, { title: '业务说明', key: 'description', minWidth: 170 }]),
        { title: '操作', slot: 'actions', width: 145 },
      ]
    },
    filtered() { return this.rows.filter(r => !this.keyword || [r.code, r.name].join(' ').includes(this.keyword.trim())) },
  },
  watch: { kind() { this.keyword = ''; this.detail = null; this.load() } },
  created() { this.load(); this.off = service.onChange(this.load) },
  beforeDestroy() { this.request++; this.off?.() },
  methods: {
    time: timeText,
    methodText(methods) { return (methods || []).map(v => v === 'fixed' ? '固定积分' : '金额比例').join('、') || '—' },
    async load() {
      const request = ++this.request, table = this.configTable
      this.loading = true
      try {
        const [options, rows] = await Promise.all([service.stage03.options(), service.stage03.query(table)])
        if (request !== this.request) return
        this.allowed = options.canMaintainSources
        this.rows = rows
        if (this.detail) this.detail = this.rows.find(r => r.code === this.detail.code) || null
        this.error = ''
      } catch (e) {
        if (request !== this.request) return
        this.error = e.message; this.rows = []; this.allowed = false; this.editing = false; this.detail = null
      } finally { if (request === this.request) this.loading = false }
    },
    edit(row) {
      this.originalCode = row?.code || ''
      this.form = row ? JSON.parse(JSON.stringify(row)) : { name: '', business: '', apiPath: '', description: '' }
      this.formError = ''; this.editing = true
    },
    async save() {
      this.saving = true
      try {
        if (!this.form.apiPath?.trim()) throw new Error('请填写 API 接口地址')
        const result = await service.stage03.command(this.kind === 'earn' ? 'source.save' : 'deduction.save', { data: {
          ...(this.originalCode ? { id: this.originalCode } : {}),
          name: this.form.name, business: this.form.business, description: this.form.description, apiPath: this.form.apiPath,
          ...(this.kind === 'earn' ? { integrationMode: 'query' } : {}),
        } })
        this.editing = false
        await this.load()
        const saved = this.rows.find(r => r.code === result.id)
        if (saved?.configurationError) this.detail = saved
      } catch (e) { this.formError = e.message }
      finally { this.saving = false }
    },
  },
}
</script>

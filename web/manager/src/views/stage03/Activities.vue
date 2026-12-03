<template>
  <section class="s03" aria-label="活动管理">
    <Alert v-if="error" type="error" show-icon>{{ error }}</Alert>
    <div class="s03-toolbar">
      <Button type="primary" @click="edit()">新建活动</Button>
    </div>
    <div class="s03-filters">
      <label
        ><span>活动名称</span><Input v-model="filter.keyword" placeholder="搜索活动名称" clearable
      /></label>
      <label
        ><span>发布状态</span
        ><Select v-model="filter.status" clearable placeholder="全部状态"
          ><Option v-for="v in ['未发布', '已发布', '已下架']" :key="v" :value="v">{{ v }}</Option></Select
        ></label
      >
      <label
        ><span>活动时间</span
        ><DatePicker
          type="daterange"
          placeholder="开始日期 至 结束日期"
          @on-change="
            filter.start = $event[0]
            filter.end = $event[1]
          "
      /></label>
      <label
        ><span>首页轮播</span
        ><Select v-model="carousel" clearable placeholder="全部"
          ><Option value="yes">是</Option><Option value="no">否</Option></Select
        ></label
      >
      <label>
        <span>活动状态</span>
        <Select v-model="filter.phase" clearable placeholder="全部活动状态">
          <Option v-for="v in ['未设置', '未开始', '进行中', '已结束']" :key="v" :value="v">{{ v }}</Option>
        </Select>
      </label>
    </div>
    <Table :columns="columns" :data="filtered" :loading="loading">
      <template slot="cover" slot-scope="{ row }"
        ><Picture :value="row.cover" :activity="row.id" :alt="row.title"
      /></template>
      <template slot="carouselSort" slot-scope="{ row }">{{ row.carousel ? row.sort : '—' }}</template>
      <template slot="actions" slot-scope="{ row }">
        <div class="table-actions">
          <Button size="small" @click="view = row">查看</Button
          ><Button size="small" @click="edit(row)">编辑</Button>
          <Button size="small" @click="action(row, row.status === '已发布' ? 'unpublish' : 'publish')">{{
            row.status === '已发布' ? '下架' : '发布'
          }}</Button>
          <Button v-if="row.status !== '已发布'" size="small" @click="action(row, 'delete')">删除</Button>
        </div>
      </template>
    </Table>
    <Drawer
      :title="publishIntent ? '完善发布信息' : form.id ? '编辑活动' : '新建活动'"
      :value="editing"
      class-name="s03-drawer"
      width="720"
      :closable="!pendingUploads && !saving"
      :mask-closable="false"
      @on-close="editing = false"
    >
      <div v-if="editing" :key="editorKey" ref="editor" class="s03-body">
        <Alert v-if="formError" type="error" show-icon>{{ formError }}</Alert>
        <Tabs :value="step" @on-click="selectStep" class="activity-editor-tabs">
          <TabPane label="1 基本信息" name="basic" />
          <TabPane label="2 图文详情" name="content" />
        </Tabs>
        <Form v-show="step === 'basic'" label-position="top" class="s03-form">
          <FormItem label="活动名称" required data-activity-field="title"><Input v-model="form.title" /></FormItem>
          <FormItem
            label="活动封面"
            required
            data-activity-field="cover"
            class="wide"
          >
            <ActivityPhotoField v-model="form.cover" label="封面" @pending="pendingUploads += $event" />
          </FormItem>
          <FormItem label="活动简介" class="wide"><Input v-model="form.summary" type="textarea" /></FormItem>
          <FormItem label="开始时间" required data-activity-field="start"
            ><input type="datetime-local" v-model="form.start"
          /></FormItem>
          <FormItem label="结束时间" required data-activity-field="end"
            ><input type="datetime-local" v-model="form.end"
          /></FormItem>
          <FormItem label="活动地点" required data-activity-field="location"
            ><Input v-model="form.location"
          /></FormItem>
          <FormItem label="举办单位"><Input v-model="form.organizer" /></FormItem
          ><FormItem label="咨询电话" data-activity-field="phone"><Input v-model="form.phone" /></FormItem>
          <FormItem label="首页展示"><Checkbox v-model="form.carousel">加入首页轮播</Checkbox></FormItem>
          <FormItem v-if="form.carousel" label="轮播排序" required data-activity-field="sort"
            ><InputNumber v-model="form.sort" :min="0" :precision="0"
          /></FormItem>
        </Form>
        <Form v-show="step === 'content'" label-position="top" class="s03-form">
          <FormItem
            data-activity-field="blocks"
            label="图文详情"
            required
            class="wide"
          >
            <div v-for="(b, i) in form.blocks" :key="b.editorId" class="s03-block">
              <template v-if="b.type === 'text'"
                ><Input v-model="b.text" type="textarea" :rows="3" placeholder="输入正文段落" /><Checkbox
                  v-model="b.bold"
                  >强调文字</Checkbox
                ></template
              >
              <ActivityPhotoField
                v-else
                v-model="b.image"
                label="正文图片"
                @pending="pendingUploads += $event"
              />
              <div class="s03-actions">
                <Button size="small" :disabled="i === 0 || !!pendingUploads" @click="move(i, -1)"
                  >上移</Button
                >
                <Button
                  size="small"
                  :disabled="i === form.blocks.length - 1 || !!pendingUploads"
                  @click="move(i, 1)"
                  >下移</Button
                >
                <Button size="small" :disabled="!!pendingUploads" @click="form.blocks.splice(i, 1)"
                  >删除段落</Button
                >
              </div>
            </div>
            <Button @click="addBlock('text')">添加文字</Button>
            <Button @click="addBlock('image')">添加图片</Button>
          </FormItem>
        </Form>
        <div class="business-form-footer">
          <Button :disabled="!!pendingUploads || saving" @click="editing = false">取消</Button>
          <Button v-if="step === 'content'" :disabled="!!pendingUploads || saving" @click="selectStep('basic')">上一步</Button>
          <Button v-if="step === 'basic'" type="primary" :disabled="!!pendingUploads || saving" @click="selectStep('content')">下一步</Button>
          <template v-else>
            <Button
              :type="canPublish ? 'default' : 'primary'"
              :loading="saving && !canPublish"
              :disabled="!!pendingUploads || saving"
              @click="save()"
            >保存</Button>
            <Button
              v-if="canPublish"
              type="primary"
              :loading="saving"
              :disabled="!!pendingUploads || saving"
              @click="requestPublish"
            >保存并发布</Button>
          </template>
        </div>
      </div>
    </Drawer>
    <Modal v-model="confirmPublish" title="发布活动" :z-index="2700" :mask-closable="false">
      <p>确认发布“{{ form.title }}”并向全社区住户展示？</p>
      <div slot="footer" class="business-form-footer">
        <Button @click="confirmPublish=false">取消</Button>
        <Button type="primary" @click="submitPublish">确认发布</Button>
      </div>
    </Modal>
    <Drawer title="活动详情" :value="!!view" class-name="s03-drawer" width="680" @on-close="view = null">
      <div v-if="view" class="s03-body">
        <header class="s03-summary">
          <h2>{{ view.title }}</h2>
          <Tag>{{ view.status }}</Tag><Tag>{{ view.phase }}</Tag> {{ view.id }}
        </header>
        <dl class="s03-facts">
          <div>
            <dt>开始时间</dt>
            <dd>{{ time(view.start) }}</dd>
          </div>
          <div>
            <dt>结束时间</dt>
            <dd>{{ time(view.end) }}</dd>
          </div>
          <div>
            <dt>地点</dt>
            <dd>{{ view.location || '未填写' }}</dd>
          </div>
          <div>
            <dt>举办单位</dt>
            <dd>{{ view.organizer || '未填写' }}</dd>
          </div>
          <div>
            <dt>咨询电话</dt>
            <dd>{{ view.phone || '未填写' }}</dd>
          </div>
          <div>
            <dt>首页轮播</dt>
            <dd>{{ view.carousel ? '是 · 排序 ' + view.sort : '否' }}</dd>
          </div>
          <div>
            <dt>发布人／时间</dt>
            <dd>{{ view.publisher }} {{ time(view.publishedAt) }}</dd>
          </div>
          <div>
            <dt>创建人／时间</dt>
            <dd>{{ view.creator }} {{ time(view.createdAt) }}</dd>
          </div>
          <div>
            <dt>最近修改</dt>
            <dd>{{ view.operator }} {{ time(view.updatedAt) }}</dd>
          </div>
          <div v-if="view.summary" class="wide">
            <dt>活动简介</dt>
            <dd>{{ view.summary }}</dd>
          </div>
        </dl>
        <Picture v-if="view.cover" :value="view.cover" :activity="view.id" alt="活动封面" />
        <div v-for="(b, i) in view.blocks" :key="i" class="s03-block">
          <Picture v-if="b.type === 'image'" :value="b.image" :activity="view.id" alt="正文图片" />
          <p v-else :style="{ fontWeight: b.bold ? 'bold' : 'normal', whiteSpace: 'pre-wrap' }">
            {{ b.text }}
          </p>
        </div>
        <div class="business-form-footer"><Button @click="view = null">关闭</Button></div>
      </div>
    </Drawer>
  </section>
</template>
<script>
import { service } from '../../services/foundation'
import { timeText } from '../../../../../prototype-shared/stage03/presentation'
import Picture from '../../components/stage03/Picture.vue'
import ActivityPhotoField from '../../components/stage03/ActivityPhotoField.vue'
function activityProblem(activity) {
  if (!activity.title?.trim()) return ['title', '请填写活动名称']
  if (!activity.cover) return ['cover', '请上传活动封面']
  if (!Number.isFinite(Date.parse(activity.start))) return ['start', '请选择开始时间']
  if (!Number.isFinite(Date.parse(activity.end))) return ['end', '请选择结束时间']
  if (Date.parse(activity.start) >= Date.parse(activity.end)) return ['end', '结束时间须晚于开始时间']
  if (!activity.location?.trim()) return ['location', '请填写活动地点']
  if (activity.phone && !/^[+\d\s()-]{7,20}$/.test(activity.phone)) return ['phone', '咨询电话格式不正确']
  if (activity.carousel && (!Number.isInteger(activity.sort) || activity.sort < 0)) return ['sort', '轮播排序须为非负整数']
  if (!activity.blocks.some((block) => block.text?.trim() || block.image)) {
    return ['blocks', '请填写活动图文详情']
  }
  return null
}
const local = (t) =>
  Number.isFinite(Date.parse(t))
    ? new Date(Date.parse(t) - new Date(t).getTimezoneOffset() * 60000).toISOString().slice(0, 16)
    : ''
export default {
  components: { Picture, ActivityPhotoField },
  data: () => ({
    rows: [],
    filter: { keyword: '', status: '', phase: '', start: '', end: '' },
    carousel: '',
    error: '',
    formError: '',
    loading: false,
    saving: false,
    editing: false,
    form: { blocks: [] },
    view: null,
    step: 'basic',
    pendingUploads: 0,
    publishIntent: false,
    confirmPublish: false,
    editorKey: 0,
    columns: [
      { title: '封面', slot: 'cover', width: 150 },
      { title: '活动名称', key: 'title', minWidth: 170 },
      { title: '开始时间', key: 'startText', minWidth: 170 },
      { title: '地点', key: 'location', minWidth: 130 },
      { title: '发布状态', key: 'status', width: 95 },
      { title: '活动状态', key: 'phase', width: 95 },
      { title: '轮播排序', slot: 'carouselSort', width: 95, align: 'right' },
      { title: '最近修改', key: 'updatedText', minWidth: 170 },
      { title: '操作', slot: 'actions', width: 240, fixed: 'right' },
    ],
  }),
  computed: {
    canPublish() {
      return this.form.status !== '已发布'
    },
    filtered() {
      return this.rows.filter(
        (r) =>
          (!this.filter.keyword || r.title.includes(this.filter.keyword)) &&
          (!this.filter.status || r.status === this.filter.status) &&
          (!this.filter.phase || r.phase === this.filter.phase) &&
          (!this.filter.start || timeText(r.start).slice(0, 10) >= this.filter.start) &&
          (!this.filter.end || timeText(r.start).slice(0, 10) <= this.filter.end) &&
          (!this.carousel || r.carousel === (this.carousel === 'yes')),
      )
    },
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
    showIssue([field, message]) {
      this.formError = message
      this.step = field === 'blocks' ? 'content' : 'basic'
      this.$nextTick(() => {
        const el = this.$refs.editor?.querySelector('[data-activity-field="' + field + '"]')
        el?.scrollIntoView({ block: 'nearest' })
        el?.querySelector('textarea, input, button, label[tabindex]')?.focus()
      })
    },
    selectStep(step) {
      if (this.pendingUploads || this.saving) return
      if (step === 'content' && !this.form.title?.trim()) {
        this.showIssue(['title', '请填写活动名称'])
        return
      }
      this.step = step
      this.formError = ''
    },
    async load() {
      this.loading = true
      try {
        this.rows = (await service.stage03.query('activities')).map((r) => ({
          ...r,
          startText: timeText(r.start),
          updatedText: timeText(r.updatedAt),
        }))
        this.error = ''
        if (this.view) this.view = this.rows.find((x) => x.id === this.view.id) || null
      } catch (e) {
        this.error = e.message
        this.rows = []
      } finally {
        this.loading = false
      }
    },
    edit(r, publishIntent = false) {
      this.publishIntent = publishIntent
      this.step = 'basic'
      this.editorKey++
      this.form = r
        ? JSON.parse(JSON.stringify(r))
        : {
            title: '',
            cover: '',
            summary: '',
            organizer: '',
            location: '',
            phone: '',
            start: '',
            end: '',
            carousel: false,
            sort: 0,
            blocks: [{ type: 'text', text: '', bold: false }],
          }
      this.blockSequence = 0
      this.form.blocks = this.form.blocks.map((b) => ({ ...b, editorId: ++this.blockSequence }))
      this.form.start = local(this.form.start)
      this.form.end = local(this.form.end)
      this.editing = true
      this.formError = ''
      this.pendingUploads = 0
    },
    addBlock(type) {
      this.form.blocks.push(
        type === 'text'
          ? { type, text: '', bold: false, editorId: ++this.blockSequence }
          : { type, image: '', editorId: ++this.blockSequence },
      )
    },
    move(i, d) {
      const b = this.form.blocks.splice(i, 1)[0]
      this.form.blocks.splice(i + d, 0, b)
    },
    checkForm() {
      const issue = activityProblem(this.form)
      if (issue) this.showIssue(issue)
      return !issue
    },
    requestPublish() {
      if (!this.saving && !this.pendingUploads && this.checkForm()) this.confirmPublish = true
    },
    submitPublish() {
      this.confirmPublish = false
      this.save(true)
    },
    async save(publish = false) {
      if (this.saving || this.pendingUploads || !this.checkForm()) return
      this.saving = true
      this.formError = ''
      try {
        await service.stage03.command('activity.save', {
          data: {
            ...this.form,
            blocks: this.form.blocks.map(({ editorId, ...block }) => block),
            start: new Date(this.form.start).toISOString(),
            end: new Date(this.form.end).toISOString(),
          },
          publish,
        })
        this.editing = false
        await this.load()
      } catch (e) {
        this.formError = e.message
      } finally {
        this.saving = false
      }
    },
    action(r, action) {
      const issue = action === 'publish' && activityProblem(r)
      if (issue) {
        this.edit(r, true)
        this.showIssue(issue)
        return
      }
      const title = { publish: '发布活动', unpublish: '下架活动', delete: '删除活动' }[action]
      this.$Modal.confirm({
        title,
        render: (h) => h('p', '确认' + title + '“' + r.title + '”？'),
        onOk: async () => {
          try {
            await service.stage03.command('activity.' + action, { id: r.id })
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

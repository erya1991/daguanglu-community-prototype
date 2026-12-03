<script setup lang="ts">
import { ref, computed, onUnmounted } from 'vue'
import { onShow, onPullDownRefresh } from '@dcloudio/uni-app'
import { service } from '@/services/foundation'
import AppPage from '../ui/components/AppPage.vue'
import AppNavbar from '../ui/components/AppNavbar.vue'
import BaseCard from '../ui/components/BaseCard.vue'
import AppButton from '../ui/components/AppButton.vue'
import FilterBar from '../ui/components/FilterBar.vue'
import Picture from './Picture.vue'
import Facts from './Facts.vue'
import { ruleSummary, timeText } from '@core/stage03/presentation.js'
const props = defineProps<{ mode: string; id?: string }>()
const options = ref<any>({ communities: [], rules: [] }),
  rows = ref<any[]>([]),
  detail = ref<any>(null),
  account = ref<any>(null),
  error = ref(''),
  loading = ref(true),
  saving = ref(false),
  search = ref(''),
  type = ref(''),
  start = ref(''),
  end = ref(''),
  expanded = ref(''),
  showSummary = ref(false),
  community = ref(''),
  signResult = ref<any>(null)
let ticket = 0
const title = computed(
  () =>
    (({ activities: '社区活动', activity: '活动详情', points: '我的积分', ledger: '积分明细' }) as any)[
      props.mode
    ],
)
const filtered = computed(() =>
  rows.value.filter((r) =>
    props.mode === 'activities'
      ? r.title.includes(search.value)
      : (!type.value || (r.category || r.type) === type.value) &&
        (!start.value || timeText(r.at).slice(0, 10) >= start.value) &&
        (!end.value || timeText(r.at).slice(0, 10) <= end.value),
  ),
)
const categories = ['获取', '使用', '扣回', '人工调整']
const feePath = '/pages/stage01/fees/index'
const links: Record<string, {url: string; label: string}> = {
  SERVICE: {url: '/pages/service/catalog', label: '查看便民服务'},
  PROPERTY: {url: feePath, label: '去缴物业费'},
}
const earningWays = computed(() => (account.value?.earningWays || []).map((way: any) => ({
  ...way, link: links[way.sourceCode],
})))
function ledgerTitle(row: any) {
  if (row.type === '返还') return '退回已用积分'
  const source = row.sourceName || row.source
  const type = row.typeDisplay || row.type
  return type === source ? source : source + ' · ' + type
}
function openBusiness(url: string) { uni.navigateTo({url}) }
const showRules = ref(false),
  dateDraft = ref({ start: '', end: '' }),
  rangeError = ref('')
const sign = computed(() => account.value?.signin || signResult.value)
const signinName = computed(() => options.value.sourceConfigs?.find((source: any) => source.code === 'SIGNIN')?.name || '每日签到')
const ledgerFilters = computed(() => [
  {
    key: 'type',
    label: '变动类型',
    value: type.value,
    options: categories.map((value) => ({ value, label: value })),
  },
])
const rangeLabel = computed(() =>
  start.value || end.value ? (start.value || '不限起日') + ' 至 ' + (end.value || '不限止日') : '',
)
function openDates() {
  dateDraft.value = { start: start.value, end: end.value }
  rangeError.value = ''
}
function applyDates() {
  const range = dateDraft.value
  if (range.start && range.end && range.start > range.end) {
    rangeError.value = '结束日期须不早于开始日期'
    return
  }
  start.value = range.start
  end.value = range.end
  expanded.value = ''
  rangeError.value = ''
}
function filterType(_key: string, value: string) {
  type.value = value
  expanded.value = ''
}
function clearDates() {
  start.value = ''
  end.value = ''
  rangeError.value = ''
}
const metrics = [
  ['earned', '累计获取'],
  ['used', '累计使用'],
  ['returned', '累计返还'],
  ['recovered', '累计扣回'],
]
function go(path: string) {
  uni.navigateTo({ url: '/pages/stage03/' + path })
}
async function load() {
  const t = ++ticket
  loading.value = true
  try {
    await service.start()
    const o = await service.stage03.options()
    if (t !== ticket) return
    options.value = o
    community.value = o.community
    if (props.mode === 'activities') {
      const next = await service.stage03.query('activities')
      if (t !== ticket) return
      rows.value = next
    } else if (props.mode === 'activity') {
      const next = await service.stage03.record('activities', props.id)
      if (t !== ticket) return
      detail.value = next
    } else if (props.mode === 'points') {
      const next = await service.stage03.record('accounts')
      if (t !== ticket) return
      if (account.value?.id !== next.id) signResult.value = null
      account.value = next
    } else if (props.mode === 'ledger') {
      const ledger = await service.stage03.query('ledger')
      if (t !== ticket) return
      rows.value = ledger
    }
    error.value = ''
  } catch (e: any) {
    if (t !== ticket) return
    account.value = null
    error.value = e.message
    detail.value = null
    rows.value = []
  } finally {
    if (t === ticket) loading.value = false
  }
}
async function signin() {
  if (saving.value) return
  saving.value = true
  try {
    signResult.value = await service.stage03.command('signin', { community: community.value })
    await load()
  } catch (e: any) {
    uni.showModal({ title: '签到未完成', content: e.message, showCancel: false })
  } finally {
    saving.value = false
  }
}
onShow(load)
onPullDownRefresh(async () => {
  await load()
  uni.stopPullDownRefresh()
})
const off = service.onChange(load)
onUnmounted(() => {
  ticket++
  off()
})
</script>
<template>
  <AppPage secondary>
    <template #navbar><AppNavbar :title="title" show-back /></template>
    <view class="s03-mobile">
      <view v-if="error" class="error"
        ><text>{{ error }}</text
        ><AppButton size="compact" variant="secondary" @click="load">重新读取</AppButton></view
      >
      <text v-if="loading && !rows.length && !detail && !account" class="muted">正在读取…</text>
      <template v-if="mode === 'activities'">
        <FilterBar v-model="search" placeholder="搜索活动名称" />
        <BaseCard v-for="r in filtered" :key="r.id" :padded="false">
          <view class="activity-card" role="link" @click="go('activity?id=' + r.id)">
            <Picture :value="r.cover" :activity="r.id" :alt="r.title" variant="thumb" :previewable="false" />
            <view class="activity-copy"
              ><view class="heading"
                ><text class="title">{{ r.title }}</text
                ><text class="tag">{{ r.phase }}</text></view
              >
              <text class="muted">{{ timeText(r.start) }} 至 {{ timeText(r.end) }}</text
              ><text class="muted">{{ r.location }}</text>
            </view>
          </view>
        </BaseCard>
        <BaseCard v-if="!loading && !filtered.length">暂无可查看的活动</BaseCard>
      </template>
      <template v-if="mode === 'activity' && detail">
        <Picture :value="detail.cover" :activity="detail.id" :alt="detail.title" />
        <BaseCard
          ><view class="heading"
            ><text class="title">{{ detail.title }}</text
            ><text class="tag">{{ detail.phase }}</text></view
          >
          <text v-if="detail.summary" class="paragraph">{{ detail.summary }}</text>
          <text class="muted">时间：{{ timeText(detail.start) }} 至 {{ timeText(detail.end) }}</text>
          <text class="muted">地点：{{ detail.location }}</text
          ><text v-if="detail.organizer" class="muted">举办单位：{{ detail.organizer }}</text>
          <text v-if="detail.phone" class="muted">咨询电话：{{ detail.phone }}</text>
        </BaseCard>
        <BaseCard
          ><view v-for="(b, i) in detail.blocks" :key="i" class="paragraph">
            <Picture v-if="b.type === 'image'" :value="b.image" :activity="detail.id" alt="正文图片" />
            <text v-else :class="{ emphasis: b.bold }">{{ b.text }}</text>
          </view></BaseCard
        >
      </template>
      <template v-if="mode === 'points' && account">
        <view class="balance">
          <view class="heading"><text>可用积分</text><button class="balance-link" @click="go('ledger')">积分明细 ›</button></view>
          <text class="balance-number">{{ account.available }}</text>
          <text v-if="account.referenceDiscount != null" class="balance-note">参考可抵扣 ¥{{ (account.referenceDiscount / 100).toFixed(2) }}，实际可抵金额以缴费账单为准。</text>
          <view class="card-actions"><AppButton variant="secondary" size="compact" @click="openBusiness(feePath)">去缴物业费</AppButton></view>
        </view>
        <text v-if="account.available < 0" class="muted">积分余额为负，暂不可抵扣物业费。</text>
        <BaseCard
          ><view class="heading"
            ><text class="title">{{ signinName }}</text
            ><text class="tag">{{
              account.signin ? '已领取' : account.signinReward ? '今日未签到' : '暂未开放'
            }}</text></view
          >
          <text v-if="account.signinReward && !account.signin" class="muted"
            >{{ account.signRule?.summary || ('今日签到可获得 ' + account.signinReward + ' 积分') }}</text
          >
          <view v-if="sign"
            ><text>签到成功，获得 {{ sign.reward }} 积分。</text
            ><text class="muted">{{ sign.date }} · {{ timeText(sign.at) }}</text></view
          >
          <view class="card-actions"
            ><AppButton
              size="compact"
              :loading="saving"
              :disabled="!!account.signin || !account.signinReward"
              @click="signin"
              >{{
                account.signin ? '今日已签到' : account.signinReward ? '签到领取积分' : '签到暂未开放'
              }}</AppButton
            ></view
          >
        </BaseCard>
        <BaseCard>
          <text class="title">积分获取方式</text>
          <view v-for="way in earningWays" :key="way.sourceCode" class="rule">
            <text class="way-name">{{ way.sourceName }}</text>
            <text class="muted">{{ way.trigger }}</text>
            <text>{{ way.summary }}</text>
            <view v-if="way.link" class="card-actions"><AppButton variant="secondary" size="compact" @click="openBusiness(way.link.url)">{{ way.link.label }}</AppButton></view>
          </view>
          <text v-if="!earningWays.length" class="muted">当前社区暂无开放的消费积分获取方式。</text>
        </BaseCard>
        <BaseCard>
          <button class="disclosure" :aria-expanded="showSummary" @click="showSummary = !showSummary">
            <text>账户摘要</text><text>{{ showSummary ? '收起' : '展开' }}</text>
          </button>
          <view v-if="showSummary"
            ><view v-for="m in metrics" :key="m[0]" class="fact-pair"
              ><text>{{ m[1] }}</text
              ><text>{{ account[m[0]] }}</text></view
            ><text class="muted">关联房屋</text><text>{{ account.houses.join('、') }}</text></view
          >
          <button v-if="account.useRule" class="disclosure" :aria-expanded="showRules" @click="showRules = !showRules">
            <text>物业费抵扣规则</text><text>{{ showRules ? '收起' : '展开' }}</text>
          </button>
          <text v-if="showRules && account.useRule" class="muted">{{ ruleSummary(account.useRule) }}</text>
        </BaseCard>
      </template>
      <template v-if="mode === 'ledger'">
        <FilterBar
          hide-search
          :filters="ledgerFilters"
          has-more
          :active-more="!!rangeLabel"
          @filter="filterType"
          @open="openDates"
          @reset="dateDraft = { start: '', end: '' }"
          @apply="applyDates"
        >
          <view class="date-fields">
            <picker
              mode="date"
              :value="dateDraft.start"
              :end="dateDraft.end || undefined"
              @change="dateDraft.start = $event.detail.value"
              ><view
                >开始日期 <text>{{ dateDraft.start || '请选择' }}</text></view
              ></picker
            >
            <picker
              mode="date"
              :value="dateDraft.end"
              :start="dateDraft.start || undefined"
              @change="dateDraft.end = $event.detail.value"
              ><view
                >结束日期 <text>{{ dateDraft.end || '请选择' }}</text></view
              ></picker
            >
          </view>
        </FilterBar>
        <text v-if="rangeError" class="error">{{ rangeError }}</text>
        <view v-if="rangeLabel" class="date-chip"
          ><text>{{ rangeLabel }}</text
          ><button aria-label="清除日期" @click="clearDates">清除日期</button></view
        >
        <BaseCard v-for="r in filtered" :key="r.id">
          <view @click="expanded = expanded === r.id ? '' : r.id">
            <view class="heading"
              ><text class="title">{{ ledgerTitle(r) }}</text
              ><text :class="r.quantity > 0 ? 'positive' : 'negative'"
                >{{ r.quantity > 0 ? '+' : '' }}{{ r.quantity }}</text
              ></view
            >
            <text class="muted">{{ timeText(r.at) }} · 变更后余额 {{ r.available }} 分</text>
            <view class="card-actions"
              ><AppButton variant="secondary" size="compact">{{
                expanded === r.id ? '收起' : '查看详情'
              }}</AppButton></view
            >
          </view>
          <Facts v-if="expanded === r.id" :row="r" ledger />
        </BaseCard>
        <BaseCard v-if="!loading && !filtered.length">当前没有积分记录</BaseCard>
      </template>
    </view>
  </AppPage>
</template>
<style scoped lang="scss">
.s03-mobile {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  font-size: 15px;
  line-height: 1.6;
  color: $color-text-primary;
}
.s03-mobile :deep(.filter-bar) {
  margin-bottom: 0;
}
.s03-mobile :deep(.base-card--padded) {
  padding: 12px;
}
.s03-mobile text {
  overflow-wrap: anywhere;
}
.heading,
.fact-pair,
.date-chip,
.card-actions,
.date-fields picker view {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.heading {
  align-items: baseline;
}
.title {
  font-weight: 600;
  font-size: 17px;
}
.muted {
  display: block;
  color: $color-text-secondary;
  font-size: 14px;
  margin-top: 4px;
}
.tag {
  flex: none;
  border-radius: 6px;
  padding: 1px 6px;
  font-size: 12px;
  background: $color-primary-light;
  color: $color-primary;
}
.activity-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
}
.activity-copy {
  flex: 1;
  min-width: 0;
}
.activity-copy .title {
  font-size: 16px;
}
.activity-copy .muted {
  font-size: 13px;
}
.paragraph {
  display: block;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  padding: 4px 0;
}
.emphasis {
  font-weight: 600;
}
.balance {
  padding: 18px 20px;
  color: white;
  background: $color-primary;
  border-radius: $radius-card;
}
.balance-number {
  display: block;
  font-size: 40px;
  font-weight: 600;
  line-height: 1.35;
}
.balance-link {
  margin: 0; padding: 0 4px; background: transparent; color: white;
  font-size: 14px; line-height: 44px;
}
.balance-link::after { border: 0; }
.balance-note, .account-note { display: block; font-size: 14px; }
.way-name { font-weight: 600; }
.card-actions {
  justify-content: flex-end;
  margin-top: 6px;
}
.card-actions :deep(.app-button) {
  margin: 0;
}
.disclosure {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 44px;
  padding: 5px 0;
  background: white;
  color: $color-text-primary;
  font-size: 15px;
  line-height: 1.5;
  text-align: left;
  border-radius: 0;
}
.disclosure + .disclosure {
  border-top: 1px solid $color-border;
}
.disclosure text:last-child {
  color: $color-primary;
  font-size: 14px;
}
.disclosure::after,
.date-chip button::after {
  border: 0;
}
.rule,
.fact-pair {
  padding: 8px 0;
  border-bottom: 1px solid $color-border;
}
.date-fields picker view {
  min-height: 44px;
  padding: 8px 0;
}
.date-chip {
  padding: 0 12px;
  background: $color-primary-light;
  color: $color-primary;
  border-radius: 8px;
  font-size: 14px;
}
.date-chip button {
  margin: 0;
  min-height: 44px;
  background: transparent;
  color: $color-primary;
  font-size: 14px;
  line-height: 44px;
}
.positive {
  color: $color-primary;
  font-weight: 600;
}
.negative {
  color: #734e36;
  font-weight: 600;
}
.error {
  color: $color-error;
}
</style>

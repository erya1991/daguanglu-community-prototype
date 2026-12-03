<script setup lang="ts">
import AppButton from "../ui/components/AppButton.vue";
import FilterBar from "../ui/components/FilterBar.vue";
import FormField from "../ui/components/FormField.vue";
import { ref, computed, onUnmounted, watch, nextTick } from "vue";
import { onShow } from "@dcloudio/uni-app";
import { service, APP } from "@/services/foundation";
import AppPage from "../ui/components/AppPage.vue";
import AppNavbar from "../ui/components/AppNavbar.vue";
import Details from "./Details.vue";
import RewardSummary from "../stage03/RewardSummary.vue";
import { calculate } from "@core/stage03/points.js";
import { format } from "@core/stage01/ui.js";
const props = withDefaults(
  defineProps<{
    mode: string;
    id?: string;
    kind?: string;
    payment?: string;
    table?: string;
  }>(),
  { id: "", kind: "物业费", payment: "", table: "" }
);
const rows = ref<any[]>([]),
  row = ref<any>(null),
  paymentRow = ref<any>(null),
  error = ref(""),
  busy = ref(false),
  saving = ref(false),
  filter = ref(""),
  category = ref("bills"),
  options = ref<any>({ houses: [] }),
  house = ref(""),
  startDate = ref(""),
  endDate = ref(""),
  business = ref(""),
  community = ref(""),
  estate = ref("");
let generation = 0;
const charging = computed(() => props.mode.startsWith("charge")),
  paying = computed(() => props.mode === "pay"),
  isList = computed(() => ["list", "records", "charges"].includes(props.mode)),
  table = computed(
    () =>
      props.table ||
      (props.mode === "records" || props.mode === "record"
        ? "payments"
        : charging.value
        ? category.value
        : props.kind === "停车月租"
        ? "monthly"
        : props.kind === "临停"
        ? "temporary"
        : "bills")
  );
const title = computed(
  () =>
    ((
      {
        list: "物业费账单",
        detail: "物业费账单",
        pay: "确认缴费",
        records: "缴费记录",
        record: "缴费凭证",
        charges: "收费查询",
        charge: "收费详情",
      } as any
    )[props.mode])
);
const filtered = computed(() =>
  rows.value.filter(
    (r) =>
      (!filter.value ||
        [r._title, r._subtitle, r._id].join(" ").includes(filter.value)) &&
      (!house.value || r.BL07 === house.value) &&
      (!startDate.value || r._date?.slice(0, 10) >= startDate.value) &&
      (!endDate.value || r._date?.slice(0, 10) <= endDate.value) &&
      (!business.value || r.PY02 === business.value) &&
      (!community.value || r._scope?.community === community.value) &&
      (!estate.value || r._scope?.estate === estate.value)
  )
);
const canPay = computed(
  () =>
    !charging.value &&
    row.value &&
    !row.value._paymentPending &&
    (!paymentRow.value || ["失败", "已关闭"].includes(paymentRow.value.PY12)) &&
    (table.value === "bills"
      ? row.value.BL16 > 0
      : table.value === "temporary"
      ? row.value.TB08 > 0
      : row.value.MO10 === "待支付")
);
const amount = computed(() =>
  table.value === "bills"
    ? row.value?.BL16
    : table.value === "monthly"
    ? row.value?.MO09
    : row.value?.TB08
);
const pointQuote = ref<any>(null), usePoints = ref(false), chosenPoints = ref('');
const pointsFocus = ref(false), pointsError = ref(''), showBill = ref(false), confirming = ref(false);
const selectionIssue = computed(() => {
  if (!usePoints.value) return '';
  const n = Number(chosenPoints.value), q = pointQuote.value;
  if (!chosenPoints.value.trim() || !Number.isSafeInteger(n)) return '请输入整数积分';
  if (!q?.enabled) return '积分抵扣规则未启用';
  if (n < q.minimum) return '本单最低使用 ' + q.minimum + ' 积分';
  if (n > q.maximum) return '本单最多使用 ' + q.maximum + ' 积分';
  if (n % q.step) return '请按 ' + q.step + ' 积分的整数倍填写';
  return '';
});
const discount = computed(() => !usePoints.value ? 0 : selectionIssue.value ? null :
  Number(chosenPoints.value) * pointQuote.value.rule.exchangeValue / pointQuote.value.rule.exchangePoints);
const previewCash = computed(() => discount.value === null ? null : Number(amount.value) - discount.value);
const expectedReward = computed(() => pointQuote.value?.earnRule && previewCash.value !== null
  ? calculate(pointQuote.value.earnRule, previewCash.value) : null);
async function refreshQuote(g = generation) {
  const next = table.value === 'bills' && canPay.value ? await service.stage03.quote({id:props.id}) : null;
  if (g !== generation) return;
  pointQuote.value = next;
  if (!next?.maximum) {
    usePoints.value = false;
    chosenPoints.value = '';
    pointsError.value = '';
  }
}
function togglePoints(e:any) {
  usePoints.value = e.detail.value;
  chosenPoints.value = usePoints.value ? String(pointQuote.value.maximum) : '';
  pointsError.value = '';
}
function pointsChanged(e:any) { chosenPoints.value = String(e.detail.value); pointsError.value = ''; }
function showPointError(message:string) {
  pointsError.value = message;
  pointsFocus.value = false;
  uni.showModal({ title:'请核对积分选择', content:message, showCancel:false, success:async () => {
    if (!usePoints.value) return;
    await nextTick();
    uni.pageScrollTo({selector:'#payment-points', duration:0});
    pointsFocus.value = true;
  }});
}
const money = (v: any) => "¥" + (Number(v || 0) / 100).toFixed(2);
function openPoints(){uni.navigateTo({url:'/pages/stage03/ledger'})}
function go(path: string, params: Record<string, any> = {}) {
  uni.navigateTo({
    url:
      "/pages/stage01/" +
      path +
      "?" +
      Object.entries(params)
        .map(([k, v]) => k + "=" + encodeURIComponent(String(v)))
        .join("&"),
  });
}
async function load() {
  const g = ++generation;
  busy.value = true;
  error.value = "";
  try {
    options.value = await service.stage01.options();
    if (isList.value) {
      const data = await service.stage01.query(table.value);
      if (g === generation) rows.value = data;
    } else {
      const data = await service.stage01.record(table.value, props.id);
      if (g !== generation) return;
      row.value = data;
      if (paying.value) {
        const payments = await service.stage01.query("payments");
        paymentRow.value = props.payment
          ? await service.stage01.record("payments", props.payment)
          : payments.filter((p) => p.PY03 === props.id).slice(-1)[0] || null;
      }
    }
    await refreshQuote(g);
  } catch (e: any) {
    if (g !== generation) return;
    error.value = e.message;
    row.value = null;
    rows.value = [];
  } finally {
    if (g === generation) busy.value = false;
  }
}
async function pay() {
  if (saving.value || confirming.value || !canPay.value) return;
  if (selectionIssue.value) { showPointError(selectionIssue.value); return; }
  confirming.value = true;
  const points = usePoints.value ? Number(chosenPoints.value) : 0;
  let confirmedCash = Number(amount.value);
  try {
    if (table.value === 'bills') {
      const quote = await service.stage03.quote({id:props.id, points});
      pointQuote.value = quote;
      confirmedCash = quote.cash;
    }
  } catch (e:any) {
    confirming.value = false;
    await load();
    showPointError(e.message);
    return;
  }
  uni.showModal({
    title: "确认缴费",
    content:
      "收款方：" +
      options.value.config.company +
      "；应付 " +
      money(confirmedCash) + "。",
    fail: () => { confirming.value = false; },
    success: async (r) => {
      confirming.value = false;
      if (!r.confirm || saving.value) return;
      saving.value = true;
      error.value = "";
      try {
        const result = await service.stage01.command("pay", {
          id: row.value._id,
          kind: props.kind,
          revision: row.value._rev,
          quoteVersion: row.value.TB11,
          points,
          confirmedCash,
          operation:
            "pay-" +
            row.value._id +
            "-" +
            row.value._rev +
            "-" +
            (paymentRow.value?._id || "first"),
        });
        uni.redirectTo({
          url:
            "/pages/stage01/fees/pay?id=" +
            props.id +
            "&kind=" +
            encodeURIComponent(props.kind) +
            "&payment=" +
            result.id,
        });
      } catch (e: any) {
        await load();
        error.value = e.message;
      } finally {
        saving.value = false;
      }
    },
  });
}
async function queryOriginal() {
  if (saving.value) return;
  saving.value = true;
  try {
    await service.stage01.command("queryPayment", { id: paymentRow.value._id });
    await load();
  } catch (e: any) {
    error.value = e.message;
  } finally {
    saving.value = false;
  }
}
function open(r: any) {
  go(
    charging.value
      ? "charges/detail"
      : props.mode === "records"
      ? "payments/detail"
      : "fees/detail",
    { id: r._id, table: table.value }
  );
}
onShow(async () => {
  await nextTick();
  await load();
});
watch(
  () => [props.id, props.payment, props.table],
  () => {
    load();
  }
);
const off = service.onChange(load);
onUnmounted(() => {
  generation++;
  off();
});
const filterDraft=ref<any>({start:'',end:''});
const feeFilters=computed(()=>[
 ...(charging.value?[{key:'community',label:'社区',value:community.value,options:options.value.communities||[]},{key:'estate',label:'小区',value:estate.value,options:(options.value.estates||[]).filter((e:any)=>!community.value||e.community===community.value)}]:[]),
 ...(table.value==='bills'?[{key:'house',label:'房屋',value:house.value,options:options.value.houses||[]}]:[]),
 ...(table.value==='payments'?[{key:'business',label:'业务',value:business.value,options:['物业费','停车月租','临停'].map(v=>({value:v,label:v}))}]:[])
]);
function feeFilter(key:string,v:string){if(key==='community'){community.value=v;estate.value=''}if(key==='estate')estate.value=v;if(key==='house')house.value=v;if(key==='business')business.value=v}
</script>
<template>
  <AppPage secondary
    ><template #navbar><AppNavbar :title="title" show-back /></template
    ><view class="s1-mobile fee-page"
      ><text v-if="error" class="error">{{ error }}</text
      ><text v-if="busy" class="muted">正在读取…</text
      ><template v-if="isList"
        ><view v-if="charging" class="actions"
          ><button
            v-for="t in [
              { id: 'bills', name: '物业费' },
              { id: 'monthly', name: '月租' },
              { id: 'temporary', name: '临停' },
              { id: 'payments', name: '支付' },
            ]"
            :key="t.id"
            :class="{ primary: category === t.id }"
            @click="
              category = t.id;
              load();
            "
          >
            {{ t.name }}
          </button></view
        ><FilterBar v-model="filter" placeholder="搜索编号或内容" :filters="feeFilters" has-more :active-more="!!startDate||!!endDate" @filter="feeFilter" @open="filterDraft={start:startDate,end:endDate}" @reset="filterDraft={start:'',end:''}" @apply="startDate=filterDraft.start;endDate=filterDraft.end"><FormField label="开始日期"><picker mode="date" :value="filterDraft.start" @change="filterDraft.start=$event.detail.value"><view>{{filterDraft.start||'全部日期'}}</view></picker></FormField><FormField label="结束日期"><picker mode="date" :value="filterDraft.end" @change="filterDraft.end=$event.detail.value"><view>{{filterDraft.end||'全部日期'}}</view></picker></FormField></FilterBar><text class="muted"
          >{{
            table === "bills"
              ? "按费用开始日期"
              : table === "payments"
              ? "按渠道付款日期"
              : table === "monthly"
              ? "按订单创建日期"
              : "按入场日期"
          }}查询</text
        ><text class="muted" data-field="QF12">共 {{ filtered.length }} 条</text
        ><view v-for="r in filtered" :key="r._id" class="card" @click="open(r)"
          ><text class="card-title">{{ r._title }}</text
          ><text class="muted">{{ r._subtitle || r._id }}</text
          ><text v-if="r._amount !== undefined" class="amount">{{
            money(r._amount)
          }}</text
          ><text class="state">{{ r._status }}</text
          ><text class="link">查看详情 ›</text></view
        ><view v-if="!busy && !filtered.length" class="card" data-field="QF13"
          >当前没有可查询记录<button @click="load">重新读取</button></view
        ></template
      ><template v-else-if="row"
        ><view class="card"
          ><text class="card-title">{{ row._title }}</text
          ><text class="muted">{{ row._subtitle || row._id }}</text
          ><text class="state">{{ row._status }}</text
          ><text v-if="row._amount !== undefined && !paying" class="amount">{{
            money(row._amount)
          }}</text></view
        ><template v-if="paying">
          <view v-if="canPay" class="card settlement">
            <text class="card-title">本次缴费</text>
            <view class="fee-line"><text>收款方</text><text>{{ options.config?.company }}</text></view>
            <view class="fee-line"><text>{{ table==='bills'?'本次可结清金额':'应缴金额' }}</text><text>{{ money(amount) }}</text></view>
            <template v-if="pointQuote?.enabled">
              <view class="fee-line"><text>使用积分</text><switch color="#1b4d53" :checked="usePoints" :disabled="!pointQuote.maximum" @change="togglePoints"/></view>
              <text class="muted">可用 {{ pointQuote.available }} 积分 · 本单最多 {{ pointQuote.maximum }} 积分</text>
              <text v-if="!pointQuote.maximum" class="muted">{{ pointQuote.unavailableReason }}。可继续使用微信缴费。</text>
              <view v-if="usePoints" id="payment-points">
                <FormField label="使用积分" required :error="pointsError"><input type="number" :value="chosenPoints" :focus="pointsFocus" :cursor-spacing="76" @blur="pointsFocus=false" @input="pointsChanged"/></FormField>
                <text class="muted">{{ pointQuote.rule.exchangePoints }} 积分抵 {{ money(pointQuote.rule.exchangeValue) }}，最低 {{ pointQuote.minimum }} 积分</text>
              </view>
              <view class="fee-line"><text>积分抵扣</text><text>{{ discount===null?'待核对':money(discount) }}</text></view>
            </template>
            <text class="fee-total">微信应付 {{ previewCash===null?'待核对':money(previewCash) }}</text>
            <text v-if="expectedReward !== null" class="muted">预计获得 {{ expectedReward }} 积分，支付并核销成功后发放。</text>
            <view class="fee-actions"><AppButton size="compact" :loading="saving" :disabled="confirming" @click="pay">{{ saving?'正在提交…':'确认缴费' }}</AppButton></view>
          </view>
          <view v-if="paymentRow" class="card settlement">
            <view class="fee-line"><text class="card-title" data-field="PY12">{{ paymentRow.PY12 }}</text><text class="state" data-field="PY17">核销 {{ paymentRow.PY17 }}</text></view>
            <view class="fee-line"><text>收款方</text><text>{{ options.config?.company }}</text></view>
            <template v-if="paymentRow.points">
              <view class="fee-line"><text>{{ paymentRow.PY17==='成功'?'账单结清金额':'本次可结清金额' }}</text><text>{{ money(paymentRow.PY04) }}</text></view>
              <view class="fee-line"><text>积分抵扣</text><text>{{ money(paymentRow.PY05) }}</text></view>
            </template>
            <view class="fee-line"><text>{{ paymentRow.PY12==='成功'?'微信实付':'微信应付' }}</text><text>{{ money(paymentRow.PY12==='成功'?paymentRow.PY07:paymentRow.PY06) }}</text></view>
            <template v-if="paymentRow.points"><text class="point-state">积分处理：{{ paymentRow.points.state }}</text>
              <text class="muted">{{ paymentRow.points.state==='已返还'?'退回已用':paymentRow.points.state==='已使用'?'本次使用':'本次选择' }} {{ paymentRow.points.points }} 积分</text>
              <RewardSummary v-if="paymentRow.points.rewardSummary" :summary="paymentRow.points.rewardSummary" pending-hint="支付并核销成功后发放。"/>
              <text v-if="paymentRow.points.reversal" class="muted">本次缴费已撤销，可在积分明细查看退回和扣回记录。</text></template>
            <text class="muted" data-field="PY16">{{ paymentRow.PY16 }}</text><text v-if="paymentRow.PY19" class="muted" data-field="PY19">普通凭证 {{ paymentRow.PY19 }}</text>
            <view class="fee-actions">
              <AppButton v-if="paymentRow.points" size="compact" variant="secondary" @click="openPoints">查看积分明细</AppButton>
              <AppButton size="compact" variant="secondary" @click="go('payments/detail',{id:paymentRow._id})">查看付款记录</AppButton>
              <AppButton v-if="['处理中','结果待确认','成功'].includes(paymentRow.PY12)" size="compact" variant="secondary" :loading="saving" @click="queryOriginal">查询原支付</AppButton>
            </view>
          </view>
          <button class="bill-disclosure" @click="showBill=!showBill">账单详情 {{ showBill?'收起':'展开' }}</button>
        </template>
        <Details v-if="!paying||showBill" :row="row" :table="table" /><button
          v-if="!charging && !paying && table === 'bills' && row.BL16 > 0"
          class="primary"
          :disabled="row._paymentPending && !row.relatedPayments?.length"
          @click="go('fees/pay', { id: row._id, kind: '物业费' })"
        >
          {{
            row._paymentPending
              ? row.relatedPayments?.length
                ? "查看付款结果"
                : "付款确认中"
              : "去缴费"
          }}</button
        ><button
          v-if="!charging && !paying && row.relatedPayments?.length"
          @click="
            go('payments/detail', {
              id: row.relatedPayments[row.relatedPayments.length - 1]._id,
            })
          "
        >
          查看本人付款记录</button
        ></template
      ><button v-if="error" @click="load">重新读取</button></view
    ></AppPage
  >
</template>
<style lang="scss" src="./stage01.scss"></style>

<style scoped lang="scss">
.fee-page { padding: 12px; }
.fee-page .card { margin: 12px 0; padding: 12px; }
.fee-line { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding: 6px 0; font-size: 14px; }
.fee-line text:first-child { flex: none; }
.fee-line text:last-child { overflow-wrap: anywhere; text-align: right; }
.fee-total,.point-state { display: block; margin-top: 8px; border-top: 1px solid $color-border; padding-top: 8px; font-weight: 600; }
.fee-total { color: $color-primary; font-size: 20px; text-align: right; }
.fee-actions { display: flex; justify-content: flex-end; align-items: center; flex-wrap: wrap; gap: 4px; }
.fee-actions :deep(.app-button) { margin: 0; }
.fee-page .bill-disclosure { width: 100%; text-align: left; }
</style>

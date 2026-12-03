<script setup lang="ts">
import {computed} from 'vue'
import {details,ruleSummary} from '@core/stage03/presentation.js'
const props=defineProps<{row:any;ledger?:boolean}>()
const ledgerKeys = ['business', 'originalLedger', 'refundId', 'reason']
const paymentKeys = ['payment', 'bill', 'usedLedger', 'rewardLedger', 'returnedLedger', 'exception']
const fields = computed(() => {
 const keys = props.ledger ? ledgerKeys : paymentKeys
 return details(props.row).filter(field => keys.includes(field.key))
})
const rules=computed(()=>['rule','useRule','earnRule'].filter(k=>props.row?.[k]).map(k=>({key:k,value:props.row[k]})))
</script>
<template><view class="s03-facts"><view v-for="f in fields" :key="f.key" class="fact" :class="{stacked:['reason','exception'].includes(f.key)}"><text class="label">{{f.label}}</text><text>{{f.value}}</text></view><view v-for="r in rules" :key="r.key" class="rule"><text>{{r.value.name}} · V{{r.value.version}}</text><text v-if="!ledger">{{ruleSummary(r.value)}}</text></view><view v-if="row?.reversal" class="rule"><text>缴费撤销 {{row.reversal.id}}</text><text>{{row.reversal.at}}</text></view></view></template>
<style scoped>.s03-facts{font-size:14px;line-height:1.7}.fact{display:flex;gap:16px;justify-content:space-between;padding:7px 0;border-bottom:1px solid #edf0ef}.fact .label{color:#586b64;flex-shrink:0;max-width:45%}.fact text:last-child{overflow-wrap:anywhere;text-align:right}.rule{padding:12px;background:#f2f7f5;margin-top:12px;border-radius:8px}.rule text{display:block}.fact.stacked{display:block}.fact.stacked text{display:block;text-align:left}.fact.stacked text:last-child{white-space:pre-wrap}</style>

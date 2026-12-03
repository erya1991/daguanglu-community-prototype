<script setup lang="ts">
import {ref,watch} from 'vue'
import {service} from '@/services/foundation'
import RewardSummary from './RewardSummary.vue'
import {ruleSummary} from '@core/stage03/presentation.js'
const props=defineProps<{business:string;revision?:number}>()
const source=ref<any>(null),error=ref('')
watch(()=>[props.business,props.revision],async(_,__,onCleanup)=>{
 let active=true
 onCleanup(()=>{active=false})
 try {
   const rows=await service.stage03.query('sources',{source:'便民服务'})
   if(active){source.value=rows.find((r:any)=>r.business===props.business)||null;error.value=''}
 } catch(e:any){if(active){source.value=null;error.value=e.message}}
},{immediate:true})
function ledger(){uni.navigateTo({url:'/pages/stage03/ledger'})}
</script>
<template><view v-if="source||error" class="points-summary"><text class="title">本单积分</text><text v-if="error">{{error}}</text><template v-else><text>{{source.rule?source.rule.name+' · V'+source.rule.version:'支付时未启用获取规则，本单不补发'}}</text><text v-if="source.rule">{{ruleSummary(source.rule)}}</text><RewardSummary v-if="source.rewardSummary" :summary="source.rewardSummary" pending-hint="订单完成后发放。"/><text v-if="source.refunded">累计成功退款 ¥{{(source.refunded/100).toFixed(2)}}</text><button @click="ledger">查看积分明细</button></template></view></template>
<style scoped>.points-summary{padding:16px;border-top:1px solid #e8eeee;font-size:14px;line-height:1.8}.points-summary text{display:block;color:#596d67}.points-summary .title{font-weight:600;color:#183f35}.points-summary button{margin:12px 0 0;font-size:14px;background:#eff6f2;color:#245c45}</style>

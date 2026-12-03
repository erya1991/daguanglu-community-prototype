<script setup lang="ts">
import {ref,watch,onUnmounted} from 'vue'
import {service} from '@/services/foundation'
const props=withDefaults(defineProps<{value:string;activity?:string;alt?:string;variant?:string;previewable?:boolean}>(), {previewable:true})
const url=ref(''),error=ref('');let ticket=0
let previewOpen=false
async function preview(){
 if(!url.value||!props.previewable)return
 const generation=ticket
 try {
  await service.stage03.attachment({attachmentId:props.value,activity:props.activity})
  if(generation!==ticket||!url.value)return
  previewOpen=true
  uni.previewImage({urls:[url.value],fail:()=>{previewOpen=false;error.value='图片暂时无法预览'}})
 } catch(e:any){if(generation===ticket){release();error.value=e.message}}
}
function release(){
 // #ifdef H5
 // The viewer may already have been dismissed by the resident.
 if(previewOpen) uni.closePreviewImage({complete:()=>{previewOpen=false}})
 if(url.value.startsWith('blob:'))URL.revokeObjectURL(url.value)
 // #endif
 url.value=''
}
async function load(){const t=++ticket;release();error.value='';if(!props.value)return;try{const file=await service.stage03.attachment({attachmentId:props.value,activity:props.activity});if(t!==ticket)return
 // #ifdef H5
 url.value=URL.createObjectURL(file.blob)
 // #endif
 // #ifdef MP-WEIXIN
 url.value=file.path
 // #endif
}catch(e:any){if(t===ticket)error.value=e.message}}
watch(()=>[props.value,props.activity],load,{immediate:true})
onUnmounted(()=>{ticket++;release()})
</script>
<template><view class="activity-picture" :class="{thumb:variant==='thumb'}"><image v-if="url" :src="url" mode="aspectFit" :aria-label="alt||'活动图片'" @click="preview"/><text v-else>{{error||'图片读取中…'}}</text></view></template>
<style scoped>.activity-picture{width:100%;height:180px;background:#edf3f1;border-radius:12px;overflow:hidden;display:flex;align-items:center;justify-content:center}.activity-picture image{width:100%;height:100%}.activity-picture text{padding:16px;color:#586a64;font-size:14px}.activity-picture.thumb{width:84px;height:84px;flex:none;border-radius:8px}</style>

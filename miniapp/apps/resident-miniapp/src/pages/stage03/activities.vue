<script setup lang="ts">
import {ref} from 'vue'
import {onLoad} from '@dcloudio/uni-app'
import Page from '@/_shared/stage03/Stage03Page.vue'
const id=ref('');onLoad((q:any)=>{id.value=q?.id||''})
</script>
<template><Page mode="activities" :id="id"/></template>

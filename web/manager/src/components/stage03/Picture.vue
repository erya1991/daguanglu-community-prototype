<template>
  <div class="activity-picture">
    <button v-if="url" type="button" :aria-label="'预览' + (alt || '活动图片')" @click="preview = true">
      <img :src="url" :alt="alt || '活动图片'">
    </button>
    <span v-else>{{ error || '图片读取中…' }}</span>
    <Modal :z-index="2700" v-model="preview" :title="alt || '活动图片'" footer-hide width="760">
      <img v-if="preview && url" :src="url" :alt="alt || '活动图片'" class="activity-preview">
    </Modal>
  </div>
</template>
<script>
import { service } from '../../services/foundation'
export default {
  props: ['value', 'activity', 'alt'],
  data: () => ({ url: '', error: '', ticket: 0, preview: false }),
  watch: { value: { immediate: true, handler: 'load' }, activity: 'load' },
  beforeDestroy() { this.ticket++; this.release() },
  methods: {
    release() {
      this.preview = false
      if (this.url) URL.revokeObjectURL(this.url)
      this.url = ''
    },
    async load() {
      const ticket = ++this.ticket
      this.release()
      this.error = ''
      if (!this.value) { this.error = '暂无封面'; return }
      try {
        const file = await service.stage03.attachment({ attachmentId: this.value, activity: this.activity })
        if (ticket === this.ticket) this.url = URL.createObjectURL(file.blob)
      } catch (e) { if (ticket === this.ticket) this.error = e.message }
    }
  }
}
</script>
<style scoped>
.activity-picture { width: 100%; height: 150px; background: #f2f4f6; border-radius: 6px; display: grid; place-items: center; }
.activity-picture button { width: 100%; height: 100%; padding: 0; border: 0; background: transparent; cursor: zoom-in; overflow: hidden; border-radius: inherit; }
.activity-picture button:focus-visible { outline: 2px solid #1766bf; }
.activity-picture img { width: 100%; height: 100%; object-fit: cover; }
.activity-preview { display: block; width: 100%; max-height: 70vh; object-fit: contain; }
</style>

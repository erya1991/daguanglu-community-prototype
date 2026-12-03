<template>
  <div class="s03-photo-field">
    <Picture v-if="value" :value="value" :alt="label"/>
    <Button v-if="value" size="small" :disabled="busy" @click="remove">移除{{ label }}</Button>
    <input type="file" accept="image/png,image/jpeg,image/webp" :aria-label="'上传' + label" :disabled="busy" @change="upload">
    <small aria-live="polite">{{ feedback }}</small>
  </div>
</template>
<script>
import Picture from './Picture.vue'
import { service } from '../../services/foundation'
export default {
  components: { Picture },
  props: ['value', 'label'],
  data: () => ({ busy: false, feedback: '' }),
  methods: {
    remove() { this.$emit('input', ''); this.feedback = '' },
    async upload(event) {
      const input = event.target
      const file = input.files[0]
      if (!file || this.busy) return
      this.busy = true
      this.$emit('pending', 1)
      this.feedback = '正在上传 ' + file.name
      try {
        const stored = await service.stage03.upload(file)
        this.$emit('input', stored.id)
        this.feedback = file.name + ' · ' + Math.ceil(file.size / 1024) + ' KB · 上传完成'
      } catch (e) {
        this.feedback = '上传失败，请重新选择；其他输入已保留。' + e.message
      } finally {
        this.busy = false
        this.$emit('pending', -1)
        input.value = ''
      }
    }
  }
}
</script>

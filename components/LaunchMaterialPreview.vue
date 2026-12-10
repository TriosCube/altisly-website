<script setup lang="ts">
import { Download, X } from '@lucide/vue'
import type { LaunchMaterial } from '~/server/utils/launchMaterials'

const props = defineProps<{ item: LaunchMaterial }>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()
const url = computed(() => `/api/write/materials/${encodeURIComponent(props.item.file)}`)
const protectedWord = props.item.file.endsWith('-protected.docx')
const pdfUrl = computed(() => url.value + '?preview=pdf')
const pdfName = computed(() => props.item.file.replace(/\.[^.]+$/, '.pdf'))
const sourceFormat = computed(() => props.item.file.split('.').pop()?.toUpperCase())
onMounted(() => dialog.value?.showModal())
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <dialog ref="dialog" aria-labelledby="material-title" class="preview-dialog rounded-isura-lg border border-base bg-surface text-body" @close="emit('close')">
    <div class="flex h-full flex-col">
      <header class="flex flex-wrap items-center gap-2 border-b border-base px-4 py-3">
        <h2 id="material-title" class="min-w-0 flex-1 text-base font-semibold">{{ item.title }}</h2>
        <a v-if="!protectedWord" :href="pdfUrl" :download="pdfName" class="inline-flex min-h-11 items-center gap-2 px-2 text-sm font-semibold text-brand-deep">
          <Download :size="16" aria-hidden="true" /> Download PDF
        </a>
        <a v-if="sourceFormat !== 'PDF'" :href="url" :download="item.file" class="inline-flex min-h-11 items-center px-2 text-sm text-subtle underline">
          {{ protectedWord ? 'Download protected Word file' : sourceFormat === 'DOCX' ? 'Editable Word file' : 'Original ' + sourceFormat }}
        </a>
        <button type="button" autofocus aria-label="Close preview" class="grid size-11 place-items-center" @click="dialog?.close()"><X :size="20" /></button>
      </header>
      <p v-if="protectedWord" class="m-auto max-w-md p-6 text-center text-subtle">This NDA is password-protected. Download the Word file and open it with its password.</p>
      <iframe v-else :src="pdfUrl + '#view=Fit'" :title="`PDF preview of ${item.title}`" class="min-h-0 w-full flex-1 border-0" />
    </div>
  </dialog>
</template>

<style scoped>
.preview-dialog { position: fixed; inset: 0; margin: auto; padding: 0; width: min(68rem, 96vw); height: min(56rem, 90dvh); }
.preview-dialog::backdrop { background: rgb(15 23 42 / 65%); }
</style>

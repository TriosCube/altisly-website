<script setup lang="ts">
import { Download, X } from '@lucide/vue'
import type { LaunchMaterial } from '~/server/utils/launchMaterials'

const props = defineProps<{ item: LaunchMaterial; materials: LaunchMaterial[] }>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()
const url = computed(() => `/api/write/materials/${encodeURIComponent(props.item.file)}`)
const ext = props.item.file.split('.').pop()?.toLowerCase()
const busy = ref(true)
const error = ref('')
const objectUrl = ref('')
const documentHtml = ref('')
const entries = ref<string[]>([])
const controller = new AbortController()

// The manifest already includes a contact sheet for each downloadable kit.
const kitCover = computed(() => props.materials.find(other =>
  other.group === props.item.group && /\.(png|jpe?g)$/i.test(other.file)
  && props.item.title.toLowerCase().includes(other.title.toLowerCase().replace(/ preview$/, '')),
))

onMounted(async () => {
  dialog.value?.showModal()
  try {
    const response = await fetch(url.value, { signal: controller.signal })
    if (!response.ok) throw new Error(String(response.status))
    const blob = await response.blob()
    if (ext === 'docx') {
      const { renderAsync } = await import('docx-preview')
      const body = document.createElement('div')
      await renderAsync(blob, body, undefined, { useBase64URL: true, renderAltChunks: false })
      documentHtml.value = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'"><style>body{margin:0}.docx-wrapper{align-items:safe center!important;padding:12px!important}</style></head><body>${body.innerHTML}</body></html>`
    } else if (ext === 'zip') {
      const { default: JSZip } = await import('jszip')
      const zip = await JSZip.loadAsync(await blob.arrayBuffer())
      entries.value = Object.values(zip.files).filter(entry => !entry.dir).map(entry => entry.name)
    } else if (!controller.signal.aborted) {
      objectUrl.value = URL.createObjectURL(blob)
    }
  } catch {
    if (!controller.signal.aborted) error.value = 'Couldn’t open this preview. Close it and try again, or download the original.'
  } finally {
    busy.value = false
  }
})

onBeforeUnmount(() => {
  controller.abort()
  if (objectUrl.value) URL.revokeObjectURL(objectUrl.value)
  dialog.value?.close()
})
</script>

<template>
  <dialog ref="dialog" aria-labelledby="material-title" class="preview-dialog rounded-isura-lg border border-base bg-surface text-body" @close="emit('close')">
    <div class="flex h-full flex-col">
      <header class="flex flex-wrap items-center gap-2 border-b border-base px-4 py-3">
        <h2 id="material-title" class="min-w-0 flex-1 text-base font-semibold">{{ item.title }}</h2>
        <a :href="url" :download="item.file" class="inline-flex min-h-11 items-center gap-2 px-2 text-sm font-semibold text-brand-deep">
          <Download :size="16" aria-hidden="true" /> Download
        </a>
        <button type="button" autofocus aria-label="Close preview" class="grid size-11 place-items-center" @click="dialog?.close()"><X :size="20" /></button>
      </header>
      <div v-if="busy || error" class="p-6 text-sm" role="status">{{ error || 'Loading preview…' }}</div>
      <iframe v-else-if="ext === 'docx'" :srcdoc="documentHtml" sandbox="" :title="item.title" class="min-h-0 w-full flex-1 border-0" />
      <iframe v-else-if="ext === 'pdf'" :src="objectUrl" :title="item.title" class="min-h-0 w-full flex-1 border-0" />
      <div v-else-if="ext === 'zip'" class="min-h-0 flex-1 overflow-auto p-5">
        <img v-if="kitCover" :src="`/api/write/materials/${kitCover.file}`" :alt="kitCover.title" class="mx-auto mb-5 max-h-[45vh] max-w-full object-contain">
        <h3 class="mb-2 font-semibold">Files in this kit ({{ entries.length }})</h3>
        <ul class="list-disc space-y-1 pl-5 text-sm"><li v-for="name in entries" :key="name" class="break-words">{{ name }}</li></ul>
      </div>
      <div v-else class="grid min-h-0 flex-1 place-items-center overflow-auto p-3">
        <img :src="objectUrl" :alt="item.title" class="max-h-full min-h-0 max-w-full object-contain">
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.preview-dialog { position: fixed; inset: 0; margin: auto; padding: 0; width: min(68rem, 96vw); height: min(56rem, 90dvh); }
.preview-dialog::backdrop { background: rgb(15 23 42 / 65%); }
</style>

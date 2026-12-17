<script setup lang="ts">
import {
  Eye, ChevronDown, Download, FileArchive, FileText, Image, Megaphone, PenLine,
  Video, Presentation, Scale, Search, Users,
} from '@lucide/vue'
import type { LaunchMaterial } from '~/server/utils/launchMaterials'

const { data: materials, status, refresh } = await useFetch<LaunchMaterial[]>('/api/write/materials', { server: false })

const preview = ref<LaunchMaterial | null>(null)
const query = ref('')
const category = ref('')
const groupIcons = {
  'Legal templates': Scale,
  'Product videos': Video,
  'Isura decks': Presentation,
  'Company and team': Users,
  'Brand and communications': Megaphone,
  'Editable stationery': PenLine,
} as const

const categories = computed(() => [...new Set((materials.value ?? []).map(item => item.group))])
const matchingFiles = computed(() => {
  const term = query.value.trim().toLowerCase()
  return (materials.value ?? []).filter(item =>
    (!category.value || item.group === category.value)
    && (!term || `${item.title} ${item.group} ${item.file}`.toLowerCase().includes(term)),
  )
})

const groups = computed(() => {
  const result = new Map<string, LaunchMaterial[]>()
  for (const item of matchingFiles.value) {
    const entries = result.get(item.group) ?? []
    entries.push(item)
    result.set(item.group, entries)
  }
  return [...result]
})

const format = (file: string) => file.slice(file.lastIndexOf('.') + 1).toUpperCase()
const isPreview = (file: string) => /\.(png|jpe?g)$/i.test(file)
const fileIcon = (file: string) => isPreview(file) ? Image : format(file) === 'ZIP' ? FileArchive : FileText
const fileCount = (length: number) => `${length} ${length === 1 ? 'file' : 'files'}`
</script>

<template>
  <p v-if="status === 'pending' || status === 'idle'" class="text-sm text-subtle" role="status">Loading launch materials…</p>
  <div v-else-if="status === 'error'" class="rounded-isura-lg border border-base bg-surface p-5 text-sm text-subtle" role="alert">
    Couldn’t load the launch materials.
    <button type="button" class="font-semibold text-brand-deep underline" @click="refresh()">Try again</button>
  </div>
  <div v-else>
    <div class="mb-6 flex flex-wrap items-center gap-3">
      <label class="materials-control relative flex min-w-[min(14rem,100%)] flex-1 items-center">
        <Search :size="17" class="pointer-events-none absolute left-4 text-muted" aria-hidden="true" />
        <span class="sr-only">Search materials</span>
        <input v-model="query" type="search" placeholder="Search files" class="w-full rounded-full py-2.5 pl-11 pr-4 text-sm text-body">
      </label>
      <label class="materials-control relative flex items-center">
        <span class="sr-only">Filter by category</span>
        <select v-model="category" class="appearance-none rounded-full py-2.5 pl-4 pr-10 text-sm text-body">
          <option value="">All categories</option>
          <option v-for="group in categories" :key="group" :value="group">{{ group }}</option>
        </select>
        <ChevronDown :size="16" class="pointer-events-none absolute right-3.5 text-muted" aria-hidden="true" />
      </label>
      <span class="shrink-0 text-xs font-medium tabular-nums text-subtle" role="status">{{ fileCount(matchingFiles.length) }}</span>
    </div>

    <div v-if="!groups.length" class="rounded-isura-lg border border-base bg-surface px-5 py-9 text-center">
      <p class="text-sm font-semibold text-body">No matching files</p>
      <button type="button" class="mt-2 text-sm font-semibold text-brand-deep underline" @click="query = ''; category = ''">
        Clear filters
      </button>
    </div>

    <div v-else class="grid items-start gap-4 xl:grid-cols-2">
      <section
        v-for="[group, items] in groups"
        :key="group"
        :aria-label="group"
        class="materials-group overflow-hidden rounded-isura-lg border bg-surface"
        :class="{ 'xl:col-span-2': items.length > 6 || groups.length === 1 }"
      >
        <header class="materials-group-header flex items-center gap-3 px-4 py-4 sm:px-5">
          <span class="materials-group-icon grid size-9 shrink-0 place-items-center rounded-isura-md">
            <component :is="groupIcons[group as keyof typeof groupIcons] ?? FileText" :size="18" aria-hidden="true" />
          </span>
          <h2 class="min-w-0 flex-1 text-base font-semibold tracking-tight text-body">{{ group }}</h2>
          <span class="shrink-0 text-xs tabular-nums text-muted">{{ fileCount(items.length) }}</span>
        </header>
        <ul class="grid gap-x-3 px-2 pb-2 pt-1 sm:px-3" :class="{ 'xl:grid-cols-2': items.length > 6 }">
          <li v-for="item in items" :key="item.file" class="min-w-0">
            <a
              v-if="item.file.endsWith('.mp4')"
              :href="`/api/write/materials/${item.file}`"
              :download="item.file"
              :aria-label="`Download ${item.title} as MP4`"
              class="materials-file flex min-h-12 items-center gap-2 rounded-isura-md px-2 text-sm text-body"
            >
              <Video :size="16" aria-hidden="true" />
              <span class="min-w-0 flex-1">{{ item.title }}</span>
              <Download :size="16" aria-hidden="true" /> Download MP4
            </a>
            <div v-else class="flex items-center gap-1">
              <button
                type="button"
                class="materials-file flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-isura-md px-2 text-left text-sm text-body"
                :aria-label="`Preview ${item.title}`"
                @click="preview = item"
              >
                <component :is="fileIcon(item.file)" :size="16" class="shrink-0 text-muted" aria-hidden="true" />
                <span class="min-w-0 flex-1">{{ item.title }}</span>
                <span class="materials-format rounded-md px-1.5 py-0.5 font-mono text-[10px] text-subtle">{{ item.file.endsWith('-protected.docx') ? 'DOCX' : 'PDF' }}</span>
                <Eye :size="15" class="materials-action shrink-0" aria-hidden="true" />
                <span class="text-xs font-medium">Preview</span>
              </button>
              <a
                :href="`/api/write/materials/${item.file}${item.file.endsWith('-protected.docx') ? '' : '?preview=pdf'}`" :download="item.file.endsWith('-protected.docx') ? item.file : item.file.replace(/\.[^.]+$/, '.pdf')"
                :aria-label="`Download ${item.title} as ${item.file.endsWith('-protected.docx') ? 'protected DOCX' : 'PDF'}`" :title="item.file.endsWith('-protected.docx') ? 'Download protected Word file' : 'Download PDF'"
                class="materials-file grid size-11 shrink-0 place-items-center rounded-isura-md text-subtle"
              ><Download :size="16" aria-hidden="true" /></a>
            </div>
          </li>
        </ul>
      </section>
    </div>
    <LaunchMaterialPreview v-if="preview" :key="preview.file" :item="preview" @close="preview = null" />
  </div>
</template>

<style scoped>
.materials-control :is(input, select) {
  min-height: 44px;
  background: var(--surface);
  border: 1px solid color-mix(in srgb, var(--muted) 66%, var(--surface));
}

.materials-control :is(input, select):focus-visible,
.materials-file:focus-visible {
  outline: 2px solid var(--brand-deep);
  outline-offset: -2px;
}

.materials-control input::placeholder {
  color: var(--muted);
}

.materials-group {
  border-color: var(--border-strong);
}

.materials-group-header {
  border-bottom: 1px solid var(--border);
}

.materials-group-icon {
  color: var(--brand-deep);
  background: color-mix(in srgb, var(--brand-deep) 12%, var(--surface));
}

.materials-format,
.materials-file:hover {
  background: var(--surface-2);
}

.materials-action {
  color: var(--muted);
}

.materials-file:is(:hover, :focus-visible) .materials-action {
  color: var(--brand-deep);
}
</style>

<script setup lang="ts">
import type { LaunchMaterial } from '~/server/utils/launchMaterials'

const { data: materials, status, refresh } = await useFetch<LaunchMaterial[]>('/api/write/materials', { server: false })

const groups = computed(() => {
  const result = new Map<string, LaunchMaterial[]>()
  for (const item of materials.value ?? []) {
    const entries = result.get(item.group) ?? []
    entries.push(item)
    result.set(item.group, entries)
  }
  return result
})
</script>

<template>
  <p v-if="status === 'pending'" class="text-sm text-muted" role="status">Loading launch materials…</p>
  <div v-else-if="status === 'error'" class="text-sm text-muted" role="alert">
    Couldn’t load the launch materials.
    <button type="button" class="font-semibold underline" @click="refresh()">Try again</button>
  </div>
  <div v-else class="grid gap-5 lg:grid-cols-2">
    <section v-for="[group, items] in groups" :key="group" class="rounded-isura-lg border border-base bg-surface">
      <h2 class="border-b border-base px-5 py-4 text-base font-bold text-body">{{ group }}</h2>
      <ul class="divide-y divide-[var(--line)]">
        <li v-for="item in items" :key="item.file">
          <a
            :href="`/api/write/materials/${item.file}`"
            target="_blank"
            rel="noopener"
            class="flex items-center justify-between gap-4 px-5 py-3 text-sm text-body hover:bg-surface-2 focus-visible:underline"
          >
            <span>{{ item.title }}</span>
            <span class="shrink-0 text-xs font-semibold uppercase text-muted">{{ item.file.split('.').pop() }}</span>
          </a>
        </li>
      </ul>
    </section>
  </div>
</template>

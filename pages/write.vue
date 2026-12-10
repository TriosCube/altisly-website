<template>
  <div class="min-h-screen" :class="authenticated ? 'bg-page' : 'bg-surface-2'">

    <!-- ── LOGIN ───────────────────────────────────────────────────────────── -->
    <div v-if="!authenticated" class="cms-sign-in min-h-screen flex items-center justify-center px-4 py-8">
      <div class="w-full max-w-sm">
        <!-- Logo -->
        <div class="text-center mb-7">
          <NuxtLink to="/" class="inline-block">
            <IcLogo size="lg" class="mx-auto" />
          </NuxtLink>
        </div>

        <div class="bg-surface rounded-isura-lg border border-strong shadow-xl p-6 sm:p-8">
          <h1 class="text-xl font-black text-body mb-1">Sign in</h1>
          <p class="text-subtle text-sm mb-6">Sign in to manage posts, enquiries, and launch materials.</p>

          <form class="flex flex-col gap-4" @submit.prevent="login">
            <div class="cv-field">
              <label for="cms-username" class="cv-field-label">Email address</label>
              <input
                id="cms-username"
                v-model="loginForm.username"
                type="text"
                autocomplete="username"
                inputmode="email"
                autocapitalize="none"
                required
                class="cv-input"
              />
            </div>
            <div class="cv-field">
              <label for="cms-password" class="cv-field-label">Password</label>
              <input
                id="cms-password"
                v-model="loginForm.password"
                type="password"
                autocomplete="current-password"
                required
                class="cv-input"
              />
            </div>

            <div v-if="loginError" role="alert" class="px-4 py-3 rounded-isura-md bg-negative-wash border border-negative-line text-body text-sm">
              {{ loginError }}
            </div>

            <button
              type="submit"
              :disabled="loginPending"
              class="w-full btn-base btn-lime mt-1 py-3 text-sm disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {{ loginPending ? 'Signing in…' : 'Open dashboard' }}
            </button>
          </form>
        </div>
      </div>
    </div>

    <!-- ── DASHBOARD ───────────────────────────────────────────────────────── -->
    <template v-else>

      <!-- Top bar -->
      <header class="sticky top-0 z-50 border-b border-base bg-surface">
        <div class="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:h-20 sm:px-6 lg:px-8">
          <NuxtLink to="/" class="inline-flex shrink-0 items-center">
            <IcLogo size="lg" />
          </NuxtLink>
          <div class="flex items-center gap-3 sm:gap-5">
            <NuxtLink
              to="/blog"
              target="_blank"
              class="hidden items-center gap-1.5 text-sm font-medium text-subtle transition-colors hover:text-body sm:inline-flex"
            >
              View blog <ArrowUpRight :size="15" aria-hidden="true" />
            </NuxtLink>
            <span class="hidden border-l border-base pl-5 text-sm font-medium text-subtle sm:block">{{ signedInName }}</span>
            <button
              type="button"
              class="inline-flex items-center gap-2 rounded-full border border-strong px-3 py-2 text-sm font-medium text-body transition-colors hover:bg-surface-2"
              @click="logout"
            >
              <LogOut :size="15" aria-hidden="true" />
              Log out
            </button>
          </div>
        </div>
      </header>

      <div
        class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8"
        :class="{ 'grid gap-5 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8': view === 'list' }"
      >
        <aside v-if="view === 'list'" class="self-start lg:sticky lg:top-28">
          <div class="rounded-isura-lg border border-strong bg-surface p-2">
            <button
              type="button"
              class="flex w-full items-center justify-between gap-3 rounded-isura-md px-3 py-2.5 text-sm font-semibold text-body lg:hidden"
              aria-controls="cms-sidebar"
              :aria-expanded="mobileMenuOpen"
              @click="mobileMenuOpen = !mobileMenuOpen"
            >
              <span class="flex items-center gap-2.5">
                <Menu :size="17" aria-hidden="true" />
                Menu
              </span>
              <ChevronDown :size="16" aria-hidden="true" :class="{ 'rotate-180': mobileMenuOpen }" />
            </button>
            <nav
              id="cms-sidebar"
              aria-label="CMS sections"
              class="lg:block"
              :class="mobileMenuOpen ? 'block' : 'hidden'"
            >
              <ul class="grid gap-1">
                <li v-for="item in dashboardMenu" :key="item.id">
                  <NuxtLink
                    v-slot="{ href, navigate }"
                    :to="{ path: '/write', query: item.id === 'posts' ? {} : { tab: item.id } }"
                    custom
                  >
                    <a
                      :href="href"
                      :aria-current="dashboardTab === item.id ? 'page' : undefined"
                      class="flex min-h-11 items-center gap-2.5 rounded-isura-md border px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[var(--brand-deep)]"
                      :class="dashboardTab === item.id ? 'cms-menu-current' : 'border-transparent text-subtle hover:bg-surface-2 hover:text-body'"
                      @click="mobileMenuOpen = false; navigate($event)"
                    >
                      <component :is="item.icon" :size="17" class="shrink-0" aria-hidden="true" />
                      {{ item.label }}
                    </a>
                  </NuxtLink>
                </li>
              </ul>
            </nav>
          </div>
        </aside>

        <!-- ── EDITOR ── -->
        <template v-if="view === 'editor'">
          <div class="flex items-center justify-between mb-6">
            <button @click="cancelEdit" class="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-body transition-colors group">
              <svg class="w-4 h-4 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
              </svg>
              Back to posts
            </button>
            <h1 class="text-lg font-black text-body">{{ editPost.id ? 'Edit post' : 'New post' }}</h1>
          </div>

          <div v-if="saveError" class="mb-4 px-4 py-3 rounded-isura-md bg-negative-wash border border-negative-line text-negative text-sm">
            {{ saveError }}
          </div>

          <form @submit.prevent="savePost" class="flex flex-col lg:flex-row gap-6 items-start">

            <!-- Main column -->
            <div class="flex-1 space-y-4">
              <div>
                <label class="write-label">Title</label>
                <input
                  v-model="editPost.title"
                  @input="autoSlug"
                  type="text"
                  required
                  class="write-input"
                  placeholder="Post title…"
                />
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div class="sm:col-span-2">
                  <label class="write-label">Slug</label>
                  <input v-model="editPost.slug" type="text" required class="write-input font-mono text-sm" />
                </div>
                <div>
                  <label class="write-label">Status</label>
                  <select v-model="editPost.status" class="write-input">
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="write-label">Author</label>
                  <input v-model="editPost.author" type="text" class="write-input" placeholder="Your name" />
                </div>
                <div>
                  <label class="write-label">Category</label>
                  <select v-model="editPost.category" class="write-input">
                    <option value="Product">Product</option>
                    <option value="Engineering">Engineering</option>
                    <option value="Market">Market</option>
                    <option value="Company">Company</option>
                  </select>
                </div>
              </div>

              <div>
                <label class="write-label">Cover image URL</label>
                <input
                  v-model="editPost.coverImage"
                  type="url"
                  class="write-input"
                  placeholder="https://… (optional)"
                />
                <img
                  v-if="editPost.coverImage"
                  :src="editPost.coverImage"
                  alt=""
                  class="w-full h-40 object-cover rounded-isura-md border border-base mt-3"
                />
              </div>

              <div>
                <label class="write-label">Excerpt</label>
                <textarea v-model="editPost.excerpt" rows="2" required class="write-input resize-none" placeholder="Brief summary shown in listing…" />
              </div>

              <div>
                <label class="write-label flex items-center justify-between">
                  Content
                  <span class="text-muted-2 font-normal normal-case tracking-normal">Markdown supported</span>
                </label>
                <textarea
                  v-model="editPost.content"
                  rows="24"
                  required
                  class="write-input font-mono text-sm resize-y"
                  placeholder="## Your first heading&#10;&#10;Write your post in Markdown…"
                />
              </div>

              <!-- Bottom actions -->
              <div class="flex items-center justify-between pt-2">
                <p v-if="editPost.slug" class="text-xs text-muted-2">
                  Preview at:
                  <NuxtLink :to="`/blog/${editPost.slug}`" target="_blank" class="text-brand-deep hover:underline">/blog/{{ editPost.slug }}</NuxtLink>
                </p>
                <div class="flex gap-3 ml-auto">
                  <button type="button" @click="cancelEdit" class="px-5 py-2.5 rounded-isura-md border border-base text-sm font-semibold text-muted hover:bg-surface-2 transition-colors">
                    Cancel
                  </button>
                  <button type="submit" :disabled="savePending" class="btn-base btn-lime px-6 py-2.5 text-sm disabled:opacity-60 disabled:cursor-not-allowed">
                    {{ savePending ? 'Saving…' : (editPost.id ? 'Update post' : 'Save post') }}
                  </button>
                </div>
              </div>
            </div>

            <!-- Sidebar widgets -->
            <div class="lg:w-64 space-y-4 flex-shrink-0 w-full">

              <!-- Tags -->
              <div class="bg-surface rounded-isura-lg border border-base p-4">
                <h3 class="text-xs font-bold text-muted-2 uppercase tracking-wider mb-3">Tags</h3>
                <div class="flex flex-wrap gap-1.5 mb-3">
                  <button
                    v-for="tag in allKnownTags"
                    :key="tag"
                    type="button"
                    @click="toggleTag(tag)"
                    class="px-2.5 py-1 rounded-full text-xs font-semibold transition-all border"
                    :class="editPost.tags.includes(tag)
                      ? 'bg-brand text-on-brand border-brand'
                      : 'bg-surface-2 text-muted border-base hover:border-strong'"
                  >
                    {{ tag }}
                  </button>
                </div>
                <div class="flex gap-2">
                  <input
                    v-model="newTag"
                    type="text"
                    placeholder="New tag…"
                    class="flex-1 px-3 py-1.5 rounded-lg border border-base text-xs focus:outline-none focus:ring-2 focus:ring-[var(--brand-deep)]"
                    @keydown.enter.prevent="addTag"
                  />
                  <button type="button" @click="addTag" class="px-3 py-1.5 rounded-lg bg-surface-2 text-xs font-semibold text-muted hover:bg-surface-3 transition-colors">
                    Add
                  </button>
                </div>
              </div>

              <!-- Preview stats -->
              <div class="bg-surface rounded-isura-lg border border-base p-4">
                <h3 class="text-xs font-bold text-muted-2 uppercase tracking-wider mb-3">Preview</h3>
                <div class="space-y-2 text-xs">
                  <div class="flex items-center justify-between">
                    <span class="text-muted">Words</span>
                    <span class="font-semibold text-body">{{ wordCount }}</span>
                  </div>
                  <div class="flex items-center justify-between">
                    <span class="text-muted">Read time</span>
                    <span class="font-semibold text-body">{{ readTimePreview }}</span>
                  </div>
                  <div class="flex items-center justify-between">
                    <span class="text-muted">Status</span>
                    <span
                      class="font-semibold px-2 py-0.5 rounded-full"
                      :class="editPost.status === 'published' ? 'bg-brand text-on-brand' : 'bg-surface-2 text-muted'"
                    >
                      {{ editPost.status }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </template>

        <!-- ── DASHBOARD CONTENT ── -->
        <main v-else class="min-w-0">
          <!-- Header -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h1 class="text-3xl font-bold tracking-tight text-body sm:text-[2.125rem]">
                {{ dashboardTabs[dashboardTab] }}
              </h1>
              <p class="mt-1.5 text-sm text-subtle">
                {{ dashboardTab === 'posts'
                  ? 'Manage, publish, and organise all blog content.'
                  : dashboardTab === 'enquiries'
                    ? 'Review enquiry records routed to hello@altisly.com.'
                    : 'Download Altisly and Isura launch files.' }}
              </p>
            </div>
            <button
              v-if="dashboardTab === 'posts'"
              @click="createPost"
              class="btn-base btn-lime whitespace-nowrap self-start sm:self-auto"
            >
              + New post
            </button>
          </div>

          <template v-if="dashboardTab === 'posts'">
            <!-- Stats -->
            <div class="grid grid-cols-3 gap-4 mb-6">
              <div class="bg-surface rounded-isura-lg border border-base p-4 shadow-sm">
                <p class="text-xs text-muted-2 mb-1">Total</p>
                <p class="text-2xl font-black text-body">{{ posts.length }}</p>
              </div>
              <div class="bg-surface rounded-isura-lg border border-base p-4 shadow-sm">
                <p class="text-xs text-muted-2 mb-1">Published</p>
                <p class="text-2xl font-black text-positive">{{ publishedCount }}</p>
              </div>
              <div class="bg-surface rounded-isura-lg border border-base p-4 shadow-sm">
                <p class="text-xs text-muted-2 mb-1">Drafts</p>
                <p class="text-2xl font-black text-muted">{{ draftCount }}</p>
              </div>
            </div>

            <!-- Filters + search -->
            <div class="bg-surface rounded-isura-lg border border-base shadow-sm mb-4">
              <div class="flex flex-wrap items-center gap-3 p-4 border-b border-base">
                <div class="flex gap-2">
                  <button
                    v-for="f in (['all', 'published', 'draft'] as const)"
                    :key="f"
                    @click="listFilter = f"
                    class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                    :class="listFilter === f ? 'bg-invert text-invert' : 'bg-surface-2 text-muted hover:bg-surface-3'"
                  >
                    {{ f.charAt(0).toUpperCase() + f.slice(1) }}
                    <span class="ml-1 opacity-60">
                      ({{ f === 'all' ? posts.length : f === 'published' ? publishedCount : draftCount }})
                    </span>
                  </button>
                </div>
                <input
                  v-model="searchQuery"
                  type="search"
                  placeholder="Search posts…"
                  class="ml-auto px-3 py-1.5 rounded-lg border border-base text-xs focus:outline-none focus:ring-2 focus:ring-[var(--brand-deep)] w-48"
                />
              </div>

              <!-- Loading -->
              <div v-if="postsLoading" class="p-8 text-center text-muted-2 text-sm">Loading posts…</div>

              <!-- Empty -->
              <div v-else-if="filteredListPosts.length === 0" class="p-8 text-center text-muted-2 text-sm">
                <template v-if="posts.length === 0">
                  No posts yet.
                  <button @click="createPost" class="text-brand-deep font-semibold hover:underline ml-1">Create your first post →</button>
                </template>
                <template v-else>No posts match this filter.</template>
              </div>

              <!-- Table -->
              <div v-else class="overflow-x-auto">
                <table class="w-full text-sm">
                  <thead class="bg-surface-2 border-b border-base">
                    <tr>
                      <th class="text-left px-5 py-3 text-xs font-bold text-muted-2 uppercase tracking-wider">Title</th>
                      <th class="text-left px-4 py-3 text-xs font-bold text-muted-2 uppercase tracking-wider">Status</th>
                      <th class="text-left px-4 py-3 text-xs font-bold text-muted-2 uppercase tracking-wider hidden md:table-cell">Category</th>
                      <th class="text-left px-4 py-3 text-xs font-bold text-muted-2 uppercase tracking-wider hidden lg:table-cell">Updated</th>
                      <th class="text-right px-5 py-3 text-xs font-bold text-muted-2 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[var(--border)]">
                    <tr v-for="p in filteredListPosts" :key="p.id" class="hover:bg-surface-2 transition-colors">
                      <td class="px-5 py-4">
                        <p class="font-semibold text-body text-sm">{{ p.title }}</p>
                        <p class="text-muted-2 text-xs mt-0.5">/blog/{{ p.slug }}</p>
                      </td>
                      <td class="px-4 py-4">
                        <span
                          class="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full"
                          :class="p.status === 'published' ? 'bg-brand text-on-brand' : 'bg-surface-2 text-muted'"
                        >
                          {{ p.status }}
                        </span>
                      </td>
                      <td class="px-4 py-4 hidden md:table-cell">
                        <span class="text-xs text-muted">{{ p.category || '—' }}</span>
                      </td>
                      <td class="px-4 py-4 hidden lg:table-cell">
                        <span class="text-xs text-muted-2">{{ formatDate(p.updatedAt || p.createdAt) }}</span>
                      </td>
                      <td class="px-5 py-4">
                        <div class="flex items-center justify-end gap-2 flex-wrap">
                          <NuxtLink
                            v-if="p.status === 'published'"
                            :to="`/blog/${p.slug}`"
                            target="_blank"
                            class="px-2.5 py-1 rounded-lg border border-base text-brand-deep text-xs font-semibold hover:bg-surface-2 transition-colors"
                          >
                            View
                          </NuxtLink>
                          <button
                            @click="toggleStatus(p)"
                            class="px-2.5 py-1 rounded-lg border border-base text-muted text-xs font-semibold hover:bg-surface-2 transition-colors"
                          >
                            {{ p.status === 'published' ? 'Unpublish' : 'Publish' }}
                          </button>
                          <button
                            @click="editExisting(p)"
                            class="px-2.5 py-1 rounded-lg border border-base text-muted text-xs font-semibold hover:bg-surface-2 transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            @click="deletePost(p.id)"
                            :disabled="deletingId === p.id"
                            class="px-2.5 py-1 rounded-lg border border-negative-line text-negative text-xs font-semibold hover:bg-negative-wash transition-colors disabled:opacity-50"
                          >
                            {{ deletingId === p.id ? '…' : 'Delete' }}
                          </button>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </template>

          <template v-else-if="dashboardTab === 'enquiries'">
            <div class="grid grid-cols-3 gap-4 mb-6">
              <div class="bg-surface rounded-isura-lg border border-base p-4 shadow-sm">
                <p class="text-xs text-muted-2 mb-1">Total Queries</p>
                <p class="text-2xl font-black text-body">{{ enquiries.length }}</p>
              </div>
              <div class="bg-surface rounded-isura-lg border border-base p-4 shadow-sm">
                <p class="text-xs text-muted-2 mb-1">Contact</p>
                <p class="text-2xl font-black text-body">{{ enquiries.filter((q) => q.type === 'contact').length }}</p>
              </div>
              <div class="bg-surface rounded-isura-lg border border-base p-4 shadow-sm">
                <p class="text-xs text-muted-2 mb-1">Recipient</p>
                <p class="text-sm font-black text-brand-deep mt-2">hello@altisly.com</p>
              </div>
            </div>

            <div class="bg-surface rounded-isura-lg border border-base shadow-sm mb-4">
              <div v-if="enquiriesLoading" class="p-8 text-center text-muted-2 text-sm">Loading contact queries…</div>
              <div v-else-if="enquiries.length === 0" class="p-8 text-center text-muted-2 text-sm">No contact queries yet.</div>
              <div v-else class="overflow-x-auto">
                <table class="w-full text-sm">
                  <thead class="bg-surface-2 border-b border-base">
                    <tr>
                      <th class="text-left px-5 py-3 text-xs font-bold text-muted-2 uppercase tracking-wider">Type</th>
                      <th class="text-left px-4 py-3 text-xs font-bold text-muted-2 uppercase tracking-wider">Name / Email</th>
                      <th class="text-left px-4 py-3 text-xs font-bold text-muted-2 uppercase tracking-wider hidden md:table-cell">Company</th>
                      <th class="text-left px-4 py-3 text-xs font-bold text-muted-2 uppercase tracking-wider hidden lg:table-cell">Message</th>
                      <th class="text-left px-4 py-3 text-xs font-bold text-muted-2 uppercase tracking-wider">Received</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[var(--border)]">
                    <tr v-for="q in enquiries" :key="q.id" class="hover:bg-surface-2 transition-colors align-top">
                      <td class="px-5 py-4">
                        <span class="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-surface-2 text-brand-deep border border-base">
                          {{ q.type }}
                        </span>
                      </td>
                      <td class="px-4 py-4">
                        <p class="font-semibold text-body text-sm">{{ q.name || '—' }}</p>
                        <p class="text-muted text-xs mt-0.5">{{ q.email }}</p>
                        <p class="text-muted-2 text-xs mt-0.5">Source: {{ q.sourcePage }}</p>
                      </td>
                      <td class="px-4 py-4 hidden md:table-cell">
                        <p class="text-xs text-muted">{{ q.company || '—' }}</p>
                        <p class="text-xs text-muted-2 mt-1">{{ q.country || '—' }}</p>
                      </td>
                      <td class="px-4 py-4 hidden lg:table-cell">
                        <p class="text-xs text-muted max-w-xs whitespace-pre-line">{{ q.message || q.useCase || '—' }}</p>
                      </td>
                      <td class="px-4 py-4">
                        <p class="text-xs text-muted">{{ formatDate(q.createdAt) }}</p>
                        <p class="text-[11px] text-muted-2 mt-1">{{ q.recipient }}</p>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </template>
          <LaunchMaterials v-else />
        </main>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ArrowUpRight, ChevronDown, FileText, FolderOpen, Inbox, LogOut, Menu } from '@lucide/vue'
import IcLogo from '@/components/ui/IcLogo.vue'
definePageMeta({ layout: false })

useSeoMeta({ title: 'CMS | Altisly', robots: 'noindex,nofollow' })

type BlogPost = {
  id: string
  title: string
  slug: string
  excerpt: string
  coverImage: string
  category: string
  tags: string[]
  content: string
  author: string
  status: 'draft' | 'published'
  updatedAt: string
  createdAt: string
}

type EnquiryRecord = {
  id: string
  type: 'contact' | 'api-keys' | 'newsletter'
  name: string
  email: string
  company: string
  country: string
  phone: string
  message: string
  useCase: string
  newsletter: boolean
  sourcePage: string
  recipient: string
  createdAt: string
}

const emptyPost = (): BlogPost => ({
  id: '', title: '', slug: '', excerpt: '', coverImage: '', category: 'Product',
  tags: [], content: '', author: '', status: 'draft', updatedAt: '', createdAt: '',
})

const toSlug = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-')

// ── Auth state ────────────────────────────────────────────────────────────────
const authenticated = ref(false)
const signedInName = ref('')
const loginForm = reactive({ username: '', password: '' })
const loginError = ref('')
const loginPending = ref(false)

onMounted(async () => {
  const res = await $fetch<{ authenticated: boolean; name: string }>('/api/write/session').catch(() => ({ authenticated: false, name: '' }))
  signedInName.value = res.name
  authenticated.value = res.authenticated
  if (authenticated.value) {
    await Promise.all([loadPosts(), loadEnquiries()])
  }
})

const login = async () => {
  loginPending.value = true
  loginError.value = ''
  try {
    const session = await $fetch<{ success: boolean; name: string }>('/api/write/login', {
      method: 'POST',
      body: { username: loginForm.username, password: loginForm.password },
    })
    signedInName.value = session.name
    authenticated.value = true
    loginForm.password = ''
    await Promise.all([loadPosts(), loadEnquiries()])
  } catch (error) {
    loginError.value = (error as { statusCode?: number }).statusCode === 429
      ? 'Too many sign-in attempts. Try again in a few minutes.'
      : 'Access denied. Check your email and password.'
  } finally {
    loginPending.value = false
  }
}

const logout = async () => {
  await $fetch('/api/write/logout', { method: 'POST' }).catch(() => {})
  authenticated.value = false
  signedInName.value = ''
  loginForm.username = ''
  loginForm.password = ''
}

// ── Post list ─────────────────────────────────────────────────────────────────
const posts = ref<BlogPost[]>([])
const enquiries = ref<EnquiryRecord[]>([])
const postsLoading = ref(false)
const enquiriesLoading = ref(false)
const listFilter = ref<'all' | 'published' | 'draft'>('all')
const searchQuery = ref('')
const deletingId = ref<string | null>(null)
const dashboardTabs = { posts: 'Blog Posts', enquiries: 'Contact Queries', materials: 'Launch Materials' } as const
const dashboardMenu = [
  { id: 'posts', label: 'Posts', icon: FileText },
  { id: 'enquiries', label: dashboardTabs.enquiries, icon: Inbox },
  { id: 'materials', label: dashboardTabs.materials, icon: FolderOpen },
] as const
const route = useRoute()
const dashboardTab = computed(() => {
  const tab = route.query.tab
  return tab === 'materials' || tab === 'enquiries' ? tab : 'posts'
})
const mobileMenuOpen = ref(false)

const publishedCount = computed(() => posts.value.filter((p) => p.status === 'published').length)
const draftCount = computed(() => posts.value.length - publishedCount.value)

const filteredListPosts = computed(() => {
  let list = [...posts.value].sort((a, b) =>
    (b.updatedAt || b.createdAt).localeCompare(a.updatedAt || a.createdAt),
  )
  if (listFilter.value !== 'all') list = list.filter((p) => p.status === listFilter.value)
  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase()
    list = list.filter((p) => p.title.toLowerCase().includes(q) || p.tags.join(' ').toLowerCase().includes(q))
  }
  return list
})

const loadPosts = async () => {
  postsLoading.value = true
  try {
    posts.value = await $fetch<BlogPost[]>('/api/write/posts')
  } finally {
    postsLoading.value = false
  }
}

const loadEnquiries = async () => {
  enquiriesLoading.value = true
  try {
    enquiries.value = await $fetch<EnquiryRecord[]>('/api/write/enquiries')
  } finally {
    enquiriesLoading.value = false
  }
}

const toggleStatus = async (post: BlogPost) => {
  const updated: BlogPost = {
    ...post,
    status: post.status === 'published' ? 'draft' : 'published',
    updatedAt: new Date().toISOString(),
  }
  const saved = await $fetch<BlogPost>('/api/write/posts', { method: 'POST', body: updated })
  posts.value = posts.value.map((p) => (p.id === saved.id ? saved : p))
}

const deletePost = async (id: string) => {
  if (!confirm('Delete this post permanently?')) return
  deletingId.value = id
  try {
    await $fetch(`/api/write/posts/${id}`, { method: 'DELETE' })
    posts.value = posts.value.filter((p) => p.id !== id)
  } finally {
    deletingId.value = null
  }
}

// ── Editor ────────────────────────────────────────────────────────────────────
const view = ref<'list' | 'editor'>('list')
const editPost = reactive<BlogPost>(emptyPost())
const saveError = ref('')
const savePending = ref(false)
const newTag = ref('')

const allKnownTags = computed(() => {
  const set = new Set<string>(['Product', 'Engineering', 'Market', 'Payments', 'Open Banking'])
  posts.value.forEach((p) => p.tags.forEach((t) => set.add(t)))
  editPost.tags.forEach((t) => set.add(t))
  return Array.from(set).sort()
})

const wordCount = computed(() => editPost.content.split(/\s+/).filter(Boolean).length)
const readTimePreview = computed(() => `${Math.max(1, Math.round(wordCount.value / 200))} min read`)

const autoSlug = () => {
  if (!editPost.id) editPost.slug = toSlug(editPost.title)
}

const toggleTag = (tag: string) => {
  const idx = editPost.tags.indexOf(tag)
  if (idx === -1) editPost.tags.push(tag)
  else editPost.tags.splice(idx, 1)
}

const addTag = () => {
  const t = newTag.value.trim()
  if (!t) return
  if (!editPost.tags.includes(t)) editPost.tags.push(t)
  newTag.value = ''
}

const createPost = () => {
  Object.assign(editPost, emptyPost())
  saveError.value = ''
  view.value = 'editor'
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const editExisting = (post: BlogPost) => {
  Object.assign(editPost, { ...post })
  saveError.value = ''
  view.value = 'editor'
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const cancelEdit = () => {
  view.value = 'list'
}

const savePost = async () => {
  savePending.value = true
  saveError.value = ''
  const now = new Date().toISOString()
  const payload: BlogPost = {
    ...editPost,
    id: editPost.id || crypto.randomUUID(),
    slug: editPost.slug || toSlug(editPost.title),
    updatedAt: now,
    createdAt: editPost.createdAt || now,
  }
  try {
    const saved = await $fetch<BlogPost>('/api/write/posts', { method: 'POST', body: payload })
    const idx = posts.value.findIndex((p) => p.id === saved.id)
    if (idx === -1) posts.value.unshift(saved)
    else posts.value[idx] = saved
    view.value = 'list'
  } catch {
    saveError.value = 'Could not save post. Please try again.'
  } finally {
    savePending.value = false
  }
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
</script>

<style scoped>
.cms-menu-current {
  background: color-mix(in srgb, var(--brand-deep) 12%, var(--surface));
  border-color: color-mix(in srgb, var(--brand-deep) 32%, var(--surface));
  color: var(--brand-deep);
}

.cms-sign-in {
  color-scheme: light;
}

:global(html[data-theme='dark'] .cms-sign-in) {
  color-scheme: dark;
}

.cms-sign-in .cv-input {
  height: 48px;
  padding-inline: 18px;
  border-radius: var(--radius-pill);
  border-color: color-mix(in srgb, var(--muted) 78%, var(--surface));
  font-size: 16px;
}

.cms-sign-in .cv-input:focus {
  border-color: var(--brand-deep);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--brand-deep) 16%, transparent);
}

.cms-sign-in :is(a, button):focus-visible {
  outline: 2px solid var(--brand-deep);
  outline-offset: 3px;
}

.bg-negative-wash {
  background: color-mix(in srgb, var(--negative) 12%, transparent);
}

.border-negative-line {
  border-color: color-mix(in srgb, var(--negative) 34%, transparent);
}

@reference '~/assets/css/main.css';
.write-label {
  @apply block text-xs font-bold text-muted uppercase tracking-wider mb-1.5;
}
.write-input {
  @apply w-full px-4 py-3 rounded-isura-md border border-base text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-deep)] focus:border-transparent bg-surface;
}
</style>

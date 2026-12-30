<!-- src/modules/guide/views/GuideHome.vue -->
<template>
  <div ref="root" dir="rtl" class="mx-auto max-w-4xl space-y-6 pb-12">
    <div
      class="rounded-xl border border-t-4 border-surface-border border-t-primary bg-surface-header p-5 text-center sm:p-8"
    >
      <h1 class="text-2xl font-bold text-text-primary">ماذا تريد أن تعمل؟</h1>
      <p class="mt-1 text-sm text-text-secondary">اكتب ما تبحث عنه بكلامك، أو اختر من الأسفل.</p>
      <div class="relative mx-auto mt-5 max-w-2xl">
        <AppInput
          id="guide-search"
          v-model="query"
          type="search"
          placeholder="مثال: مرتبات، عقد موظف، فاتورة مبيعات"
          input-class="!h-14 !pr-12 !text-base"
        />
        <MagnifyingGlassIcon
          class="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-text-muted"
        />
      </div>
    </div>

    <!-- نتائج البحث -->
    <section v-if="query.trim()" class="space-y-3" aria-live="polite">
      <template v-if="results.length">
        <h2 class="text-sm font-bold text-text-secondary">نتائج البحث ({{ results.length }})</h2>
        <GuideLink v-for="entry in results" :key="entry.id" :entry="entry" />
      </template>
      <div
        v-else
        class="rounded-xl border border-surface-border bg-surface-section px-6 py-12 text-center"
      >
        <p class="font-bold text-text-primary">لا يوجد شرح بهذه الكلمات</p>
        <p class="mt-1 text-sm text-text-muted">جرّب كلمة واحدة، أو ابحث في الأقسام.</p>
        <AppButton variant="outline" size="sm" class="mt-4" @click="query = ''">
          عرض الأقسام
        </AppButton>
      </div>
    </section>

    <!-- قسم واحد بترتيب قائمته: المجموعة، ثم الشاشة، ثم شروحاتها -->
    <template v-else-if="openModule">
      <nav v-if="modules.length > 1" aria-label="أقسام الدليل" class="flex flex-wrap gap-2">
        <AppButton variant="outline" size="sm" @click="showModule()">كل الأقسام</AppButton>
        <AppButton
          v-for="mod in modules"
          :key="mod.key"
          size="sm"
          :variant="mod.key === openModule.key ? 'primary' : 'outline'"
          :aria-current="mod.key === openModule.key ? 'true' : undefined"
          @click="showModule(mod.key)"
        >
          {{ mod.label }}
        </AppButton>
      </nav>

      <GuideLink v-for="cycle in openModule.cycles" :key="cycle.id" :entry="cycle" />

      <!-- كل مجموعة بطاقة واحدة: رأسها عنوان هادئ، وكل ما تحته يُضغط -->
      <section
        v-for="group in openModule.groups"
        :key="group.name"
        class="overflow-hidden rounded-xl border border-surface-border bg-surface-section"
      >
        <h2
          v-if="group.name"
          class="border-b border-surface-border bg-surface-ground px-4 py-2.5 text-sm font-bold text-text-muted"
        >
          {{ group.name }}
        </h2>
        <div class="divide-y divide-surface-border">
          <template v-for="screen in group.screens" :key="screen.name">
            <GuideLink
              v-for="article in screen.articles"
              :key="article.id"
              :entry="article"
              in-card
            />
          </template>
        </div>
      </section>
    </template>

    <!-- الأقسام بترتيب الشريط العلوي -->
    <section v-else-if="modules.length" class="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <button
        v-for="mod in modules"
        :key="mod.key"
        type="button"
        class="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-surface-border bg-surface-section px-4 py-6 hover:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
        @click="showModule(mod.key)"
      >
        <component :is="mod.icon" class="h-8 w-8 text-primary" />
        <span class="font-bold text-text-primary">{{ mod.label }}</span>
        <span class="text-xs text-text-muted">عدد الشروحات: {{ mod.count }}</span>
      </button>
    </section>

    <p
      v-else
      class="rounded-xl border border-surface-border bg-surface-section px-6 py-12 text-center text-sm text-text-muted"
    >
      لا توجد شروحات للشاشات المتاحة لك بعد.
    </p>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import { MagnifyingGlassIcon } from '@heroicons/vue/24/outline'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import GuideLink from '../components/GuideLink.vue'
import { useGuide } from '../guideContent'
import { searchGuide } from '../guideSearch'

const route = useRoute()
const router = useRouter()
const { articles, cycles, modules } = useGuide()

// البحث والقسم في الرابط، فيرجع المستخدم من الشرح إلى نفس المكان، ويرجع من القسم إلى كل الأقسام
const query = ref(String(route.query.q || ''))
watch(query, () => {
  const q = query.value.trim() || undefined
  if (q !== route.query.q) router.replace({ query: { ...route.query, q } })
})
const showModule = (module) => router.push({ query: { module } })

// محتوى الصفحة هو الذي يتحرك لا النافذة: القسم يبدأ من أوله، والرجوع من الشرح يعود إلى موضع القائمة
const root = ref(null)
const scroller = () => root.value?.closest('main')
onBeforeRouteLeave(() => {
  window.history.replaceState({ ...window.history.state, guideTop: scroller()?.scrollTop }, '')
})
onMounted(() => scroller()?.scrollTo({ top: window.history.state?.guideTop ?? 0 }))
watch(
  () => route.query,
  ({ q = '', module }, before) => {
    if (route.name !== 'GuideHome') return
    if (q !== query.value.trim()) query.value = q
    if (module !== before.module) scroller()?.scrollTo({ top: 0 })
  },
  { flush: 'post' },
)

const results = computed(() => searchGuide([...cycles, ...articles], query.value))
// من عنده قسم واحد يدخله مباشرة
const openModule = computed(() =>
  modules.length === 1 ? modules[0] : modules.find((mod) => mod.key === route.query.module),
)
</script>

<!-- src/modules/guide/views/GuideArticle.vue -->
<template>
  <GuidePage :entry="article">
    <!-- مكان الشرح داخل دورته -->
    <template #above>
      <RouterLink
        v-for="place in places"
        :key="place.cycle.id"
        :to="place.cycle.to"
        class="group flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
      >
        <ArrowPathIcon class="h-5 w-5 shrink-0 text-primary" />
        <span class="flex-1 text-text-primary">
          الخطوة <strong>{{ place.number }}</strong> من {{ place.cycle.steps.length }} في
          <strong>{{ place.cycle.title }}</strong>
        </span>
        <span class="shrink-0 font-bold text-primary-dark group-hover:underline dark:text-primary"
          >الدورة كاملة</span
        >
      </RouterLink>
    </template>

    <p
      v-if="!article.isAllowed"
      class="rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm font-bold text-text-primary"
    >
      هذه العملية تحتاج صلاحية ليست عندك، لذلك قد لا يظهر لك زرها. اطلبها من مدير النظام.
    </p>

    <section
      v-if="needs.length"
      class="rounded-xl border border-surface-border bg-surface-section p-5"
    >
      <h2 class="font-bold text-text-primary">تحتاج أولاً</h2>
      <ul class="mt-2 space-y-1.5">
        <li v-for="need in needs" :key="need.id" class="flex gap-2 text-sm">
          <span class="text-primary" aria-hidden="true">•</span>
          <RouterLink
            v-if="need.canOpen"
            :to="need.to"
            class="font-bold text-primary-dark underline dark:text-primary"
          >
            {{ need.title }}
          </RouterLink>
          <span v-else class="text-text-secondary">{{ need.title }}</span>
        </li>
      </ul>
    </section>

    <section class="rounded-xl border border-surface-border bg-surface-section p-5 sm:p-6">
      <h2 class="mb-5 text-lg font-bold text-text-primary">الخطوات</h2>
      <ol>
        <li
          v-for="(step, index) in steps"
          :key="index"
          class="group relative flex gap-4 pb-6 last:pb-0"
        >
          <!-- خط يصل الخطوات ببعضها -->
          <span
            class="absolute bottom-0 right-[17px] top-9 w-0.5 bg-surface-border group-last:hidden"
            aria-hidden="true"
          ></span>
          <span
            class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white"
            aria-hidden="true"
          >
            {{ index + 1 }}
          </span>
          <GuideText :text="step" class="pt-1 leading-8 text-text-primary" />
        </li>
      </ol>
      <div class="mt-6 border-t border-surface-border pt-5">
        <AppButton @click="openScreen">
          افتح الشاشة وجرّب
          <ArrowTopRightOnSquareIcon class="mr-2 h-4 w-4" />
        </AppButton>
        <p class="mt-2 text-xs text-text-muted">تفتح في تبويب جديد، ويبقى الشرح هنا لترجع إليه.</p>
      </div>
    </section>

    <section class="flex gap-3 rounded-xl border border-success/40 bg-success/10 px-5 py-4">
      <CheckCircleIcon class="mt-0.5 h-6 w-6 shrink-0 text-success" />
      <div>
        <h2 class="font-bold text-text-primary">النتيجة</h2>
        <GuideText :text="article.result" class="leading-8 text-text-secondary" />
      </div>
    </section>

    <section
      v-if="article.problems?.length"
      class="rounded-xl border border-surface-border bg-surface-section p-5 sm:p-6"
    >
      <h2 class="mb-4 text-lg font-bold text-text-primary">أسئلة ومشاكل شائعة</h2>
      <dl class="space-y-4">
        <div v-for="problem in article.problems" :key="problem.q">
          <dt class="font-bold text-text-primary">{{ problem.q }}</dt>
          <dd class="mt-1">
            <GuideText :text="problem.a" class="leading-8 text-text-secondary" />
          </dd>
        </div>
      </dl>
    </section>

    <!-- الخطوة السابقة والتالية في الدورة -->
    <nav
      v-for="place in places"
      :key="place.cycle.id"
      :aria-label="place.cycle.title"
      class="grid gap-3 sm:grid-cols-2"
    >
      <div v-for="side in place.sides" :key="side.label" class="space-y-1.5">
        <p class="text-xs font-bold text-text-muted">{{ side.label }}</p>
        <GuideLink v-if="side.article.canOpen" :entry="side.article" hide-caption />
        <p
          v-else
          class="rounded-xl border border-surface-border bg-surface-ground px-4 py-3.5 text-sm text-text-secondary"
        >
          {{ side.article.title }} (يقوم بها موظف آخر)
        </p>
      </div>
    </nav>

    <section v-if="related.length" class="space-y-2.5">
      <h2 class="text-sm font-bold text-text-secondary">شروحات أخرى لنفس الشاشة</h2>
      <GuideLink v-for="other in related" :key="other.id" :entry="other" hide-caption />
    </section>
  </GuidePage>
</template>

<script setup>
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  ArrowPathIcon,
  ArrowTopRightOnSquareIcon,
  CheckCircleIcon,
} from '@heroicons/vue/24/outline'
import AppButton from '@/components/ui/AppButton.vue'
import GuideLink from '../components/GuideLink.vue'
import GuidePage from '../components/GuidePage.vue'
import GuideText from '../components/GuideText.vue'
import { useGuide } from '../guideContent'

const route = useRoute()
const router = useRouter()
const { articles, cyclesOf, articleById } = useGuide()

const article = computed(() =>
  articles.find((item) => item.id === `${route.params.module}/${route.params.slug}`),
)

const needs = computed(() => (article.value.needs || []).map(articleById).filter(Boolean))

const places = computed(() =>
  article.value
    ? cyclesOf(article.value.id).map((cycle) => {
        const index = cycle.steps.findIndex((step) => step.article.id === article.value.id)
        const sides = [
          { label: 'الخطوة السابقة', article: cycle.steps[index - 1]?.article },
          { label: 'الخطوة التالية', article: cycle.steps[index + 1]?.article },
        ]
        return {
          cycle,
          number: cycle.steps[index].number,
          sides: sides.filter((side) => side.article),
        }
      })
    : [],
)

// الخطوة الأولى دائماً فتح الشاشة من القائمة، ومكانها يُقرأ من القائمة نفسها
const steps = computed(() => {
  const { menuPath, steps: written } = article.value
  return [
    `افتح ${menuPath.map((name) => `«${name}»`).join(' ← ')}`,
    ...written.map((step) => step.text),
  ]
})

const related = computed(() =>
  articles.filter((item) => item.screen === article.value.screen && item.id !== article.value.id),
)

const openScreen = () => {
  window.open(router.resolve({ name: article.value.screen }).href, '_blank')
}
</script>

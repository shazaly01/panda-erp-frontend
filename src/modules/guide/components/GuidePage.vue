<!-- src/modules/guide/components/GuidePage.vue -->
<!-- إطار صفحة الشرح وصفحة الدورة: زر الرجوع والعنوان، ورسالة لمن ليست له -->
<template>
  <div ref="root" dir="rtl" class="mx-auto max-w-3xl space-y-5 pb-12">
    <button
      type="button"
      class="flex cursor-pointer items-center gap-1.5 text-sm font-bold text-text-secondary hover:text-primary"
      @click="goBack"
    >
      <ArrowRightIcon class="h-4 w-4" />
      رجوع
    </button>

    <div
      v-if="!entry"
      class="rounded-xl border border-surface-border bg-surface-section px-6 py-12 text-center"
    >
      <p class="font-bold text-text-primary">هذا الشرح غير متاح لك</p>
      <p class="mt-1 text-sm text-text-muted">قد تكون الشاشة خارج صلاحياتك أو حُذف الشرح.</p>
    </div>

    <template v-else>
      <slot name="above" />
      <header class="space-y-2">
        <h1 class="text-2xl font-bold text-text-primary">{{ entry.title }}</h1>
        <p class="leading-7 text-text-secondary">{{ entry.when }}</p>
      </header>
      <slot />
    </template>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRightIcon } from '@heroicons/vue/24/outline'

defineProps({
  entry: { type: Object, default: null },
})

const route = useRoute()
const router = useRouter()
const root = ref(null)

// محتوى الصفحة هو الذي يتحرك لا النافذة، فيبدأ كل شرح من أوله عند الانتقال من آخر الشرح السابق
const scrollToStart = () => root.value?.closest('main')?.scrollTo({ top: 0 })
watch(() => route.path, scrollToStart, { flush: 'post' })
onMounted(scrollToStart)

const goBack = () => {
  if (window.history.state?.back?.startsWith('/app/guide')) router.back()
  else router.push({ name: 'GuideHome', query: { module: route.params.module } })
}
</script>

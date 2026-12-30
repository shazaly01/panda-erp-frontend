<!-- src/modules/guide/views/GuideCycle.vue -->
<!-- دورة كاملة: مراحلها وخطواتها بالترتيب، وكل خطوة تفتح شرحها -->
<template>
  <GuidePage :entry="cycle">
    <section
      v-for="phase in cycle.phases"
      :key="phase.name"
      class="rounded-xl border border-surface-border bg-surface-section p-5 sm:p-6"
    >
      <h2 class="text-lg font-bold text-text-primary">{{ phase.name }}</h2>
      <p v-if="phase.note" class="mt-1 text-sm text-text-muted">{{ phase.note }}</p>
      <ol class="mt-4 space-y-2.5">
        <li v-for="step in phase.steps" :key="step.article.id">
          <component
            :is="step.article.canOpen ? RouterLink : 'div'"
            :to="step.article.canOpen ? step.article.to : undefined"
            class="group flex items-center gap-4 rounded-lg px-2 py-2"
            :class="step.article.canOpen ? 'hover:bg-surface-ground' : 'opacity-70'"
          >
            <span
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold"
              :class="
                step.article.canOpen
                  ? 'bg-primary text-white'
                  : 'border border-surface-border bg-surface-ground text-text-muted'
              "
            >
              {{ step.number }}
            </span>
            <span class="min-w-0 flex-1">
              <span
                class="block font-bold"
                :class="
                  step.article.canOpen
                    ? 'text-primary-dark group-hover:underline dark:text-primary'
                    : 'text-text-primary'
                "
              >
                {{ step.article.title }}
              </span>
              <span class="mt-0.5 block text-xs text-text-muted">
                {{ step.article.canOpen ? step.article.caption : 'يقوم بها موظف آخر له صلاحيتها' }}
              </span>
            </span>
            <ChevronLeftIcon
              v-if="step.article.canOpen"
              class="h-5 w-5 shrink-0 text-text-muted group-hover:text-primary"
            />
          </component>
        </li>
      </ol>
    </section>
  </GuidePage>
</template>

<script setup>
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { ChevronLeftIcon } from '@heroicons/vue/24/outline'
import GuidePage from '../components/GuidePage.vue'
import { useGuide } from '../guideContent'

const route = useRoute()
const { cycles } = useGuide()

const cycle = computed(() => cycles.find((item) => item.id === `cycle/${route.params.slug}`))
</script>

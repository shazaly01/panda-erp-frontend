<!-- src/modules/kitchen/views/components/SectionCard.vue -->
<template>
  <article
    class="flex flex-col gap-4 rounded-xl border border-surface-border bg-surface-section p-4"
    :class="{ 'opacity-70': !section.is_active }"
  >
    <header class="flex items-start justify-between gap-2">
      <h3 class="text-lg font-bold text-text-primary">{{ section.name }}</h3>
      <AppBadge v-if="!section.is_active">موقوف</AppBadge>
      <div class="flex gap-3">
        <button
          v-if="authStore.can('kitchen.sections.update')"
          type="button"
          class="text-xs font-bold text-primary hover:underline"
          @click="$emit('edit')"
        >
          تعديل
        </button>
        <button
          v-if="authStore.can('kitchen.sections.delete')"
          type="button"
          class="text-xs font-bold text-danger hover:underline"
          @click="$emit('remove')"
        >
          حذف
        </button>
      </div>
    </header>

    <div>
      <p class="text-xs font-semibold text-text-muted">الطباخ المستلم</p>
      <template v-if="section.open_shift">
        <component
          :is="canSeeShifts ? 'button' : 'p'"
          :type="canSeeShifts ? 'button' : undefined"
          class="text-base font-bold text-text-primary"
          :class="{ 'hover:text-primary': canSeeShifts }"
          @click="canSeeShifts && $emit('show-shift', section.open_shift.id)"
        >
          {{ section.open_shift.cook?.name }}
        </component>
        <p class="text-xs text-text-muted">منذ {{ dateTimeText(section.open_shift.opened_at) }}</p>
      </template>
      <p v-else class="text-base font-bold text-warning">لا أحد</p>
    </div>

    <div v-if="section.stock" class="flex-1">
      <p class="text-xs font-semibold text-text-muted">الباقي في القسم حسب الحركات</p>
      <p v-if="section.stock.length === 0" class="text-sm text-text-muted">لا شيء</p>
      <ul v-else class="mt-1 space-y-1">
        <li
          v-for="item in section.stock"
          :key="item.product_id"
          class="flex justify-between gap-2 text-sm"
        >
          <span class="text-text-secondary">{{ item.product_name }}</span>
          <span
            class="font-bold"
            :class="item.quantity < 0 ? 'text-danger' : 'text-text-primary'"
            dir="auto"
          >
            {{ quantityText(item.quantity, item.unit_name) }}
          </span>
        </li>
      </ul>
      <p v-if="section.stock_count > section.stock.length" class="mt-1 text-xs text-text-muted">
        و{{ section.stock_count - section.stock.length }} مادة أخرى
      </p>
    </div>

    <component
      :is="canSeeShifts ? 'button' : 'div'"
      v-if="section.last_shift"
      :type="canSeeShifts ? 'button' : undefined"
      class="flex items-center justify-between gap-2 rounded-lg bg-surface-ground px-3 py-2 text-right text-sm"
      @click="canSeeShifts && $emit('show-shift', section.last_shift.id)"
    >
      <span class="text-text-secondary">آخر تسليم: {{ section.last_shift.cook_name }}</span>
      <span class="font-bold" :class="varianceClass(section.last_shift.variance_value)">
        {{ varianceText(section.last_shift.variance_value) }}
      </span>
    </component>

    <footer v-if="section.is_active" class="mt-auto flex flex-wrap gap-2">
      <template v-if="authStore.can('kitchen.shifts.handover')">
        <AppButton size="sm" class="flex-1" @click="$emit('handover')">
          {{ section.open_shift ? 'تسليم' : 'استلام' }}
        </AppButton>
        <AppButton v-if="section.open_shift" size="sm" variant="outline" @click="$emit('count')">
          جرد
        </AppButton>
      </template>
      <AppButton
        v-if="authStore.can('kitchen.movements.create')"
        size="sm"
        variant="outline"
        @click="$emit('movement')"
      >
        تالف / ضيافة
      </AppButton>
    </footer>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import AppBadge from '@/components/ui/AppBadge.vue'
import AppButton from '@/components/ui/AppButton.vue'
import { dateTimeText, quantityText, varianceClass, varianceText } from '@/modules/kitchen/format'

defineProps({
  section: { type: Object, required: true },
})

defineEmits(['handover', 'count', 'movement', 'edit', 'remove', 'show-shift'])

const authStore = useAuthStore()
const canSeeShifts = computed(() => authStore.can('kitchen.reports.view'))
</script>

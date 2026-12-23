<!-- src/modules/accounting/views/reports/components/SummaryCard.vue -->
<!-- بطاقة مؤشر زجاجية لملخص كشف الحساب (متوافقة مع الوضعين الفاتح والداكن) -->
<template>
  <div
    class="dashboard-luminous-card dashboard-kpi-card rounded-xl p-4"
    :class="{ 'ring-1 ring-primary/40': highlight }"
    :style="{ '--accent-rgb': accent }"
  >
    <div class="relative z-10 flex items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="text-xs font-extrabold text-text-muted">{{ title }}</p>
        <p
          class="mt-1.5 text-2xl font-black tracking-tight tabular-nums text-right"
          :class="valueClass"
          dir="ltr"
        >
          {{ formatNumber(value) }}
        </p>
        <p v-if="hint" class="mt-1 text-[11px] font-semibold text-text-muted truncate">
          {{ hint }}
        </p>
      </div>

      <div
        v-if="icon"
        class="dashboard-icon-gem flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
      >
        <component :is="icon" class="h-5 w-5 drop-shadow-sm" stroke-width="2" />
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  value: { type: [Number, String], default: 0 },
  hint: { type: String, default: '' },
  icon: { type: [Object, Function], default: null },
  // لون البطاقة بصيغة "R, G, B" يُستخدم للتوهج والأيقونة
  accent: { type: String, default: 'var(--primary-rgb)' },
  valueClass: { type: String, default: 'text-text-primary' },
  highlight: { type: Boolean, default: false },
})

const formatNumber = (num) => {
  return Number(num || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}
</script>

<!-- src/modules/sales/views/pos/components/TerminalSelectionCard.vue -->
<template>
  <button
    type="button"
    :aria-pressed="isSelected"
    class="w-full text-right rounded-xl border p-4 transition-all duration-200 flex flex-col justify-between gap-3 relative overflow-hidden cursor-pointer"
    :class="cardClasses"
    @click="handleSelect"
  >
    <!-- الصف العلوي: الأيقونة والاسم وحالة التحديد -->
    <div class="flex items-start justify-between gap-3">
      <div class="flex items-start gap-3 min-w-0">
        <div
          class="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border transition-colors"
          :class="iconBoxClasses"
        >
          <Squares2X2Icon v-if="isTouchMenu" class="w-5 h-5" />
          <QrCodeIcon v-else class="w-5 h-5" />
        </div>

        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <h3 class="text-sm font-extrabold text-text-primary truncate">
              {{ terminal.name }}
            </h3>
            <span
              v-if="terminal.code"
              class="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded bg-surface-ground border border-surface-border text-text-secondary shrink-0"
              dir="ltr"
            >
              {{ terminal.code }}
            </span>
          </div>

          <div class="mt-1 flex items-center gap-1.5 text-xs text-text-muted">
            <BuildingStorefrontIcon class="w-3.5 h-3.5 shrink-0" />
            <span class="truncate">{{ terminal.warehouse?.name || 'مستودع غير محدد' }}</span>
          </div>
        </div>
      </div>

      <!-- مؤشر التحديد -->
      <div class="shrink-0">
        <CheckCircleIcon v-if="isSelected" class="w-6 h-6 text-primary drop-shadow-sm" />
        <AppBadge v-else variant="success" size="xs" dot pill> متاحة </AppBadge>
      </div>
    </div>

    <!-- الصف السفلي: وضع التشغيل وعدد الكاشيرات النشطين حالياً (معلوماتي فقط) -->
    <div
      class="pt-2.5 border-t border-surface-border/70 flex items-center justify-between gap-2 flex-wrap"
    >
      <div class="flex items-center gap-2 flex-wrap">
        <AppBadge :variant="isTouchMenu ? 'primary' : 'info'" size="xs" pill>
          {{ isTouchMenu ? 'مطعم / منيو لمس' : 'سوبرماركت / باركود' }}
        </AppBadge>

        <span
          v-if="terminal.cost_center?.name"
          class="text-[11px] text-text-muted truncate max-w-[150px]"
          :title="terminal.cost_center.name"
        >
          {{ terminal.cost_center.name }}
        </span>
      </div>

      <span
        v-if="activeCashiersCount > 0"
        class="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full"
        :title="activeCashiersNames"
      >
        <UsersIcon class="w-3.5 h-3.5 shrink-0" />
        <span>{{ activeCashiersCount }} كاشير نشط</span>
      </span>
    </div>
  </button>
</template>

<script setup>
import { computed } from 'vue'
import {
  BuildingStorefrontIcon,
  CheckCircleIcon,
  QrCodeIcon,
  Squares2X2Icon,
  UsersIcon,
} from '@heroicons/vue/24/outline'
import AppBadge from '@/components/ui/AppBadge.vue'

const props = defineProps({
  terminal: {
    type: Object,
    required: true,
  },
  isSelected: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['select'])

const isTouchMenu = computed(() => props.terminal?.ui_mode === 'touch_menu')

const activeCashiersCount = computed(() => {
  if (Array.isArray(props.terminal?.open_shifts)) {
    return props.terminal.open_shifts.length
  }
  return Number(props.terminal?.open_shifts_count || (props.terminal?.is_occupied ? 1 : 0))
})

const activeCashiersNames = computed(() => {
  if (!Array.isArray(props.terminal?.open_shifts) || props.terminal.open_shifts.length === 0) {
    return ''
  }
  return props.terminal.open_shifts
    .map((s) => s.user_name)
    .filter(Boolean)
    .join('، ')
})

const cardClasses = computed(() => {
  if (props.isSelected) {
    return 'bg-surface-section border-primary ring-2 ring-primary/25 shadow-md'
  }
  return 'bg-surface-section border-surface-border hover:border-primary/60'
})

const iconBoxClasses = computed(() => {
  if (props.isSelected) {
    return 'bg-primary text-white border-primary shadow-sm'
  }
  return 'bg-surface-ground text-text-secondary border-surface-border'
})

const handleSelect = () => {
  emit('select', props.terminal)
}
</script>

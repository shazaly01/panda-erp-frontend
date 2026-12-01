<!-- src/modules/sales/views/pos/components/TerminalSelectionCard.vue -->
<template>
  <button
    type="button"
    :disabled="isOccupied"
    :aria-pressed="isSelected && !isOccupied"
    class="w-full text-right rounded-xl border p-4 transition-all duration-200 flex flex-col justify-between gap-3 relative overflow-hidden"
    :class="cardClasses"
    @click="handleSelect"
  >
    <!-- الصف العلوي: الأيقونة والاسم وحالة الاختيار/القفل -->
    <div class="flex items-start justify-between gap-3">
      <div class="flex items-start gap-3 min-w-0">
        <div
          class="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border transition-colors"
          :class="iconBoxClasses"
        >
          <LockClosedIcon v-if="isOccupied" class="w-5 h-5" />
          <Squares2X2Icon v-else-if="isTouchMenu" class="w-5 h-5" />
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

      <!-- مؤشر التحديد أو القفل -->
      <div class="shrink-0">
        <CheckCircleIcon
          v-if="isSelected && !isOccupied"
          class="w-6 h-6 text-primary drop-shadow-sm"
        />
        <AppBadge v-else-if="isOccupied" variant="danger" size="xs" dot pill> مشغولة </AppBadge>
        <AppBadge v-else variant="success" size="xs" dot pill> متاحة </AppBadge>
      </div>
    </div>

    <!-- الصف السفلي: وضع التشغيل وحالة الوردية المفتوحة إن وُجدت -->
    <div class="pt-2.5 border-t border-surface-border/70 flex flex-col gap-2">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <AppBadge :variant="isTouchMenu ? 'primary' : 'info'" size="xs" pill>
          {{ isTouchMenu ? 'مطعم / منيو لمس' : 'سوبرماركت / باركود' }}
        </AppBadge>

        <span
          v-if="terminal.cost_center?.name"
          class="text-[11px] text-text-muted truncate max-w-[160px]"
          :title="terminal.cost_center.name"
        >
          {{ terminal.cost_center.name }}
        </span>
      </div>

      <!-- تفاصيل الكاشير الشاغل للنقطة في حال الانشغال -->
      <div
        v-if="isOccupied && terminal.open_shift"
        class="rounded-lg px-2.5 py-2 bg-rose-50/90 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/30 text-xs space-y-1"
      >
        <div class="flex items-center gap-1.5 text-rose-700 dark:text-rose-300 font-bold">
          <UserIcon class="w-3.5 h-3.5 shrink-0" />
          <span class="truncate">
            مقفولة بواسطة: {{ terminal.open_shift.user_name || 'كاشير آخر' }}
          </span>
        </div>
        <div
          class="flex items-center justify-between gap-2 text-[11px] font-mono text-rose-600/80 dark:text-rose-300/80"
        >
          <span v-if="terminal.open_shift.shift_number">
            {{ terminal.open_shift.shift_number }}
          </span>
          <span v-if="terminal.open_shift.opened_at">
            منذ {{ formatOpenedAt(terminal.open_shift.opened_at) }}
          </span>
        </div>
      </div>
    </div>
  </button>
</template>

<script setup>
import { computed } from 'vue'
import {
  BuildingStorefrontIcon,
  CheckCircleIcon,
  LockClosedIcon,
  QrCodeIcon,
  Squares2X2Icon,
  UserIcon,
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

const isOccupied = computed(() => Boolean(props.terminal?.is_occupied))
const isTouchMenu = computed(() => props.terminal?.ui_mode === 'touch_menu')

const cardClasses = computed(() => {
  if (isOccupied.value) {
    return 'bg-surface-ground/70 border-surface-border/80 opacity-75 cursor-not-allowed'
  }
  if (props.isSelected) {
    return 'bg-surface-section border-primary ring-2 ring-primary/25 shadow-md cursor-pointer'
  }
  return 'bg-surface-section border-surface-border hover:border-primary/60 cursor-pointer'
})

const iconBoxClasses = computed(() => {
  if (isOccupied.value) {
    return 'bg-rose-100 text-rose-600 border-rose-200 dark:bg-rose-950/50 dark:text-rose-400 dark:border-rose-500/30'
  }
  if (props.isSelected) {
    return 'bg-primary text-white border-primary shadow-sm'
  }
  return 'bg-surface-ground text-text-secondary border-surface-border'
})

const handleSelect = () => {
  if (isOccupied.value) return
  emit('select', props.terminal)
}

const formatOpenedAt = (isoString) => {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('ar-EG', {
    hour: '2-digit',
    minute: '2-digit',
  })
}
</script>

<!-- src/modules/loyalty/cashier/CashierLoyaltyPanel.vue -->
<!-- العضو وعروض سلته بجوار الإجمالي: ما يقوله الكاشير للعميل، ولا يوقف البيع -->
<template>
  <section
    class="shrink-0 space-y-2 border-surface-border bg-surface-section px-3 py-2.5"
    :class="compact ? 'border-t' : 'rounded-2xl border shadow-sm'"
    dir="rtl"
    aria-label="ولاء العميل"
  >
    <!-- العضو -->
    <div class="flex flex-wrap items-center gap-y-1.5" :class="compact ? 'gap-x-4' : 'gap-x-5'">
      <button
        v-if="!member"
        type="button"
        class="inline-flex items-center gap-2 rounded-lg border border-dashed border-surface-border px-3 py-1.5 text-sm font-bold text-text-primary transition-colors hover:border-primary hover:text-primary"
        @click="$emit('choose-customer')"
      >
        <PhoneIcon class="h-4 w-4 text-points" />
        رقم هاتف العميل (F8)
      </button>

      <template v-else>
        <button
          :key="member.id"
          type="button"
          class="animate-loyalty-enter flex flex-wrap items-center gap-x-3 gap-y-1 text-right"
          title="تغيير العميل (F8)"
          @click="$emit('choose-customer')"
        >
          <span class="text-base font-bold text-text-primary">{{ member.name }}</span>
          <ColorName
            class="text-xs"
            :name="(member.level || member.segment)?.name"
            :color="(member.level || member.segment)?.color"
          />
        </button>

        <p v-if="!member.is_active" class="text-sm font-bold" :class="TONES.notice">
          عضويته موقوفة: لا تشمله عروض الأعضاء ولا يكسب نقاطاً.
        </p>
        <template v-else>
          <p>
            <span class="ml-1.5 text-xs text-text-muted">رصيده</span>
            <span class="text-base font-bold text-points">
              {{ pointsText(member.points_balance) }}
            </span>
            <!-- في العمود الضيق تكفي نافذة التحصيل لعرض القيمة، فتبقى المساحة لأصناف الطلب -->
            <span
              v-if="member.points_value > 0 && !compact"
              class="mr-1.5 text-xs text-text-secondary"
            >
              تساوي {{ formatCurrency(member.points_value) }}
            </span>
          </p>
          <p v-if="loyalty.points && loyalty.points.will_earn > 0">
            <span class="ml-1.5 text-xs text-text-muted">
              {{ compact ? 'يكسب' : 'يكسب من الفاتورة' }}
            </span>
            <span class="text-base font-bold text-points">
              +{{ pointsText(loyalty.points.will_earn) }}
            </span>
          </p>
          <p v-else-if="loyalty.points?.earn_blocked" class="text-xs" :class="TONES.notice">
            {{ loyalty.points.earn_blocked }}
          </p>
          <p v-if="tellCustomer" class="text-xs text-text-secondary">{{ tellCustomer }}</p>
        </template>
      </template>
    </div>

    <!-- عروض السلة -->
    <div
      v-if="loyalty.quote || loyalty.quoteError"
      class="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm"
    >
      <p v-if="loyalty.quoteError" class="font-bold" :class="TONES.notice" role="alert">
        {{ loyalty.quoteError }}
        <button
          type="button"
          class="mr-2 text-primary underline underline-offset-4"
          @click="loyalty.requote()"
        >
          إعادة المحاولة
        </button>
      </p>
      <p v-else-if="loyalty.savings > 0" :key="loyalty.savings" class="animate-loyalty-enter">
        <span class="ml-1.5 text-xs text-text-muted">وفّر العميل</span>
        <span class="text-base font-bold" :class="TONES.saving">
          {{ formatCurrency(loyalty.savings) }}
        </span>
      </p>

      <!-- الكود -->
      <form
        v-if="isCodeOpen && !loyalty.offerCode"
        class="flex items-center gap-1.5"
        @submit.prevent="applyCode"
      >
        <input
          ref="codeInput"
          v-model="code"
          type="text"
          dir="ltr"
          maxlength="50"
          autocomplete="off"
          aria-label="كود العرض"
          placeholder="الكود"
          class="h-8 w-28 rounded-lg border border-surface-border bg-surface-card px-2 text-sm font-bold text-text-primary outline-none focus:border-primary"
          @keydown.esc.stop="isCodeOpen = false"
        />
        <button type="submit" class="h-8 rounded-lg px-2 text-sm font-bold text-primary">
          تطبيق
        </button>
      </form>
      <p v-else-if="loyalty.offerCode" class="flex items-center gap-1.5">
        <span class="text-xs text-text-muted">الكود</span>
        <strong class="text-text-primary" dir="ltr">{{ loyalty.offerCode }}</strong>
        <span
          v-if="loyalty.quote?.code"
          class="text-xs font-bold"
          :class="loyalty.quote.code.applied ? TONES.saving : TONES.notice"
        >
          {{ loyalty.quote.code.message }}
        </span>
        <button
          type="button"
          class="rounded p-1 text-text-muted hover:text-danger"
          aria-label="إزالة الكود"
          @click="loyalty.setCode('')"
        >
          <XMarkIcon class="h-4 w-4" />
        </button>
      </p>
      <button v-else type="button" :class="LINK" @click="openCode">لديه كود؟</button>

      <button
        v-if="excluded.length > 0"
        type="button"
        :class="LINK"
        :aria-expanded="isReasonsOpen"
        @click="isReasonsOpen = !isReasonsOpen"
      >
        {{ isReasonsOpen ? 'إخفاء الأسباب' : `عروض لا تشمله (${excluded.length})` }}
      </button>
    </div>

    <!-- الهدية التي لم تُضف بعد -->
    <div
      v-for="suggestion in suggestions"
      :key="suggestion.offer_id"
      class="animate-loyalty-enter flex items-center justify-between gap-2 rounded-xl border border-success/40 bg-success/10 px-3 py-2"
    >
      <p class="flex min-w-0 items-center gap-2 text-sm font-bold" :class="TONES.saving">
        <GiftIcon class="h-5 w-5 shrink-0" />
        {{ suggestion.message }}
      </p>
      <AppButton
        variant="secondary"
        class="shrink-0"
        :class="{ '!px-3 !text-sm': compact }"
        :disabled="loyalty.addingGift || loyalty.isUpdating"
        @click="loyalty.addGift(suggestion)"
      >
        أضف الهدية
      </AppButton>
    </div>

    <ul
      v-if="isReasonsOpen && excluded.length > 0"
      class="animate-loyalty-enter max-h-28 space-y-1 overflow-y-auto py-0.5 text-sm leading-6"
    >
      <li v-for="offer in excluded" :key="offer.id">
        <strong class="text-text-primary">{{ offer.name }}:</strong>
        <span class="mr-1 text-text-secondary">{{ offer.reason }}</span>
      </li>
    </ul>
  </section>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue'
import { GiftIcon, PhoneIcon, XMarkIcon } from '@heroicons/vue/24/outline'
import AppButton from '@/components/ui/AppButton.vue'
import ColorName from '@/modules/loyalty/components/ColorName.vue'
import { formatCurrency } from '@/utils/formatters'
import { TONES, nextLevelText, pointsText } from '@/modules/loyalty/format'

const props = defineProps({
  loyalty: { type: Object, required: true },
  compact: { type: Boolean, default: false }, // داخل عمود السلة في شاشة اللمس
})
defineEmits(['choose-customer'])

const LINK =
  'text-xs font-bold text-text-secondary underline-offset-4 hover:text-primary hover:underline'

const member = computed(() => props.loyalty.member)
const suggestions = computed(() => props.loyalty.quote?.suggestions || [])
const excluded = computed(() => props.loyalty.quote?.excluded || [])

// جملة واحدة يقولها الكاشير للعميل: ما سيضيع منه أولاً، ثم ما بقي لمستواه التالي
const tellCustomer = computed(() => {
  const card = member.value
  if (card.expiring_points > 0) {
    return `تنتهي ${pointsText(card.expiring_points)} من رصيده خلال ${card.expiring_in_days} يوماً`
  }
  return nextLevelText(card.next_level)
})

const isReasonsOpen = ref(false)
const isCodeOpen = ref(false)
const code = ref('')
const codeInput = ref(null)

const openCode = async () => {
  code.value = ''
  isCodeOpen.value = true
  await nextTick()
  codeInput.value?.focus()
}

const applyCode = () => {
  if (!code.value.trim()) return
  props.loyalty.setCode(code.value)
  isCodeOpen.value = false
}
</script>

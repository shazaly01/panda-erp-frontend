<!-- src/modules/studies/views/studies/BasicsTab.vue -->
<template>
  <div class="grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
    <div class="space-y-4">
      <div>
        <AppInput id="basics-name" v-model="form.name" label="اسم المشروع" />
        <AppFieldError :message="form.errors.name" />
      </div>
      <div>
        <AppTextarea
          id="basics-summary"
          v-model="form.summary"
          label="الملخص في سطرين"
          placeholder="لمن يصلح المشروع؟ وما الذي يميزه؟"
          rows="2"
        >
          <template #label-append>
            <span
              class="text-xs"
              :class="form.summary.length > 300 ? 'font-bold text-danger' : 'text-text-muted'"
            >
              {{ form.summary.length }} / 300
            </span>
          </template>
        </AppTextarea>
        <AppFieldError :message="form.errors.summary" />
      </div>
      <div>
        <AppTextarea
          id="basics-description"
          v-model="form.description"
          label="الشرح (اختياري)"
          placeholder="ما يحتاج المبتدئ أن يعرفه قبل الأرقام"
          rows="6"
        />
        <AppFieldError :message="form.errors.description" />
      </div>

      <div>
        <span class="mb-1.5 block text-xs font-semibold text-text-muted">
          الولايات المناسبة للمشروع
        </span>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="region in sortedRegions"
            :key="region.id"
            type="button"
            class="rounded-full border px-3 py-1.5 text-xs font-bold transition-colors"
            :class="
              form.region_ids.includes(region.id)
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-surface-border text-text-secondary hover:border-primary/70'
            "
            :aria-pressed="form.region_ids.includes(region.id)"
            @click="toggleRegion(region.id)"
          >
            {{ region.name }}
            <span v-if="!region.is_active" class="font-normal text-text-muted">(مقفولة)</span>
          </button>
        </div>
        <p class="mt-1.5 text-xs text-text-muted">
          الدراسة تظهر في الولاية المفتوحة بعد اكتمال أسعارها.
        </p>
      </div>
    </div>

    <div class="space-y-4">
      <StudyPhoto :study-id="study.id" :url="study.image_url" @uploaded="$emit('photo', $event)" />

      <div class="space-y-4 rounded-xl border border-surface-border p-4">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <AppInput
              id="basics-cycle"
              v-model="form.cycle_name"
              label="اسم الدورة"
              placeholder="دورة، موسم، شهر"
            />
            <AppFieldError :message="form.errors.cycle_name" />
          </div>
          <div>
            <AppInput
              id="basics-cycle-days"
              v-model="form.cycle_days"
              type="number"
              label="مدتها بالأيام"
            />
            <AppFieldError :message="form.errors.cycle_days" />
          </div>
          <div>
            <AppInput
              id="basics-setup-days"
              v-model="form.setup_days"
              type="number"
              label="أيام التجهيز قبلها"
            />
            <AppFieldError :message="form.errors.setup_days" />
          </div>
          <div>
            <AppInput
              id="basics-reserve"
              v-model="form.reserve_percent"
              type="number"
              label="احتياطي للطوارئ %"
            />
            <AppFieldError :message="form.errors.reserve_percent" />
          </div>
        </div>
      </div>

      <div class="space-y-3 rounded-xl border border-surface-border p-4">
        <div>
          <AppInput
            id="basics-reviewer"
            v-model="form.reviewed_by_name"
            label="المختص الذي راجع الدراسة"
            placeholder="مثال: د. أحمد، طبيب بيطري"
          />
          <AppFieldError :message="form.errors.reviewed_by_name" />
        </div>
        <div>
          <AppInput
            id="basics-reviewed-at"
            v-model="form.reviewed_at"
            type="date"
            label="تاريخ المراجعة"
          />
          <AppFieldError :message="form.errors.reviewed_at" />
        </div>
        <p class="text-xs text-text-muted">يظهر اسمه للناس، فاكتبه بعد مراجعة فعلية وموافقته.</p>
      </div>

      <div>
        <AppInput
          id="basics-order"
          v-model="form.sort_order"
          type="number"
          label="ترتيبها في التطبيق (الأصغر أولاً)"
        />
        <AppFieldError :message="form.errors.sort_order" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppTextarea from '@/components/ui/AppTextarea.vue'
import StudyPhoto from './StudyPhoto.vue'

const form = defineModel('form', { type: Object, required: true })

const props = defineProps({
  study: { type: Object, required: true },
  regions: { type: Array, required: true },
})

defineEmits(['photo'])

const sortedRegions = computed(() =>
  [...props.regions].sort((a, b) => Number(b.is_active) - Number(a.is_active)),
)

const toggleRegion = (id) => {
  const ids = form.value.region_ids
  form.value.region_ids = ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]
}
</script>

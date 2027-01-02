<!-- src/modules/studies/views/studies/ItemsTable.vue -->
<!-- بنود قسم واحد: صف لكل بند، وعمود كمية لكل حجم -->
<template>
  <section class="rounded-xl border border-surface-border bg-surface-section">
    <header class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div>
        <h3 class="text-sm font-bold text-text-primary">{{ section.label }}</h3>
        <p class="text-xs text-text-muted">{{ section.hint }}</p>
      </div>
      <div class="flex w-full items-center gap-2 sm:w-80">
        <AppDropdown
          :id="`add-${section.value}`"
          :model-value="null"
          :options="options"
          option-label="label"
          placeholder="+ أضف بنداً"
          :show-clear="false"
          :disabled="isFull"
          @update:model-value="$emit('add', $event)"
        />
        <button
          v-if="canCreateItem"
          type="button"
          class="shrink-0 text-xs font-bold text-primary hover:underline"
          @click="$emit('create')"
        >
          بند جديد
        </button>
      </div>
    </header>

    <div v-if="rows.length" class="overflow-x-auto border-t border-surface-border">
      <table class="min-w-full text-right" @keydown.enter.prevent="focusBelow">
        <thead class="bg-surface-ground text-xs text-text-muted">
          <tr>
            <th class="px-4 py-2 font-semibold">البند</th>
            <th v-for="size in sizes" :key="size.key" class="min-w-[110px] px-2 py-2 font-semibold">
              {{ size.name || 'حجم' }}
            </th>
            <th v-if="!isOutput" class="min-w-[190px] px-2 py-2 font-semibold">في أي خطوة؟</th>
            <th v-if="section.value === 'running'" class="min-w-[110px] px-2 py-2 font-semibold">
              يُدفع قبل البيع %
            </th>
            <th class="min-w-[150px] px-2 py-2 font-semibold">ملاحظة</th>
            <th class="w-10 px-2 py-2"><span class="sr-only">حذف</span></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-surface-border">
          <tr v-for="row in rows" :key="row.key" class="align-top">
            <td class="min-w-[150px] px-4 py-2.5">
              <p class="text-sm font-bold text-text-primary">{{ row.name }}</p>
              <p class="text-xs text-text-muted">{{ row.unit }}</p>
              <AppFieldError :message="row.errors.quantities || row.errors.item_id" />
            </td>
            <td v-for="size in sizes" :key="size.key" class="px-2 py-2">
              <AppCurrencyInput
                :id="`quantity-${row.key}-${size.key}`"
                v-model="row.quantities[size.key]"
                :data-column="size.key"
                symbol=""
                placeholder="الكمية"
                input-class="placeholder:font-sans"
                :aria-label="`كمية ${row.name} في ${size.name}`"
              />
            </td>
            <td v-if="!isOutput" class="px-2 py-2">
              <AppDropdown
                :id="`item-step-${row.key}`"
                v-model="row.stepKey"
                :options="steps"
                option-label="label"
                option-value="key"
                placeholder="اختر الخطوة"
                :filter="false"
                :show-clear="false"
              />
            </td>
            <td v-if="section.value === 'running'" class="px-2 py-2">
              <AppInput
                :id="`item-upfront-${row.key}`"
                v-model="row.upfront_percent"
                type="number"
              />
              <AppFieldError :message="row.errors.upfront_percent" />
            </td>
            <td class="px-2 py-2">
              <AppInput :id="`item-note-${row.key}`" v-model="row.note" placeholder="اختياري" />
            </td>
            <td class="px-2 py-3">
              <button
                type="button"
                class="text-text-muted hover:text-danger"
                :aria-label="`احذف ${row.name}`"
                @click="$emit('remove', row)"
              >
                <TrashIcon class="h-5 w-5" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { TrashIcon } from '@heroicons/vue/24/outline'
import AppCurrencyInput from '@/components/ui/AppCurrencyInput.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'

const props = defineProps({
  section: { type: Object, required: true }, // { value, label, hint }
  rows: { type: Array, required: true }, // صفوف النموذج نفسها
  sizes: { type: Array, required: true },
  steps: { type: Array, required: true }, // [{ key, label }]
  options: { type: Array, required: true }, // البنود المسجلة
  canCreateItem: { type: Boolean, default: false },
  isFull: { type: Boolean, default: false },
})

defineEmits(['add', 'create', 'remove'])

const isOutput = computed(() => props.section.value === 'output')

// Enter ينزل إلى البند التالي في الحجم نفسه، فيُكتب كل حجم من ورقته دفعة واحدة
const focusBelow = (event) => {
  const column = event.target.closest('[data-column]')?.dataset.column
  if (!column) return
  const inputs = [...event.currentTarget.querySelectorAll(`[data-column="${column}"] input`)]
  inputs[inputs.indexOf(event.target) + 1]?.focus()
}
</script>

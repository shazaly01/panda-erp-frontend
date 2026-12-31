<!-- src/modules/loyalty/views/members/BulkEnrollDialog.vue -->
<!-- ضم عملاء مسجلين في النظام إلى الولاء دفعة واحدة -->
<template>
  <AppDialog
    :model-value="true"
    title="إضافة عملاء حاليين إلى الولاء"
    size="2xl"
    :loading="saving"
    @update:model-value="$emit('close')"
  >
    <div v-if="done" class="space-y-4" dir="rtl">
      <p class="text-lg font-bold" :class="TONES.saving">
        أُضيف {{ numberText(done.enrolled) }} عضواً.
      </p>
      <template v-if="done.skipped.length > 0">
        <p class="text-sm font-bold" :class="TONES.notice">
          لم يُضف {{ numberText(done.skipped.length) }}:
        </p>
        <ul class="divide-y divide-surface-border rounded-xl border border-surface-border">
          <li v-for="row in done.skipped" :key="row.partner_id" class="px-4 py-2.5 text-sm">
            <span class="font-bold text-text-primary">{{ row.name }}</span>
            <span class="block text-text-secondary">{{ row.reason }}</span>
          </li>
        </ul>
      </template>
    </div>

    <div v-else class="space-y-4" dir="rtl">
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <AppDropdown
          id="bulk-segment"
          v-model="segmentId"
          label="يُضافون إلى شريحة"
          :options="segments"
          :filter="false"
          :show-clear="false"
          placeholder="اختر الشريحة"
        />
        <AppInput
          id="bulk-search"
          v-model="searchText"
          label="بحث"
          placeholder="اسم العميل أو هاتفه"
          @update:model-value="search"
        />
      </div>

      <div class="flex items-center justify-between gap-3 text-sm">
        <AppCheckbox
          id="bulk-page"
          :model-value="isPageSelected"
          label="تحديد كل الظاهر"
          @update:model-value="togglePage"
        />
        <span class="font-bold text-text-primary">المحدد: {{ numberText(selected.size) }}</span>
      </div>

      <div class="overflow-hidden rounded-xl border border-surface-border">
        <p v-if="loading" class="py-10 text-center text-sm text-text-muted">جارٍ التحميل...</p>
        <p v-else-if="items.length === 0" class="py-10 text-center text-sm text-text-muted">
          لا يوجد عملاء بهذا البحث.
        </p>
        <ul v-else class="max-h-72 divide-y divide-surface-border overflow-y-auto">
          <li v-for="customer in items" :key="customer.id">
            <label
              class="flex cursor-pointer items-center gap-3 px-4 py-2.5 hover:bg-surface-ground"
            >
              <input
                type="checkbox"
                class="h-4 w-4 rounded border-surface-border text-primary focus:ring-primary"
                :checked="selected.has(customer.id)"
                @change="toggle(customer.id)"
              />
              <span class="flex-1 text-sm font-bold text-text-primary">{{ customer.name }}</span>
              <span class="text-sm text-text-secondary" dir="ltr">
                {{ customer.phone || 'بلا هاتف' }}
              </span>
            </label>
          </li>
        </ul>
      </div>
      <AppPagination :meta="meta" @page-change="load" />
      <AppFieldError :message="error" />
    </div>

    <template #footer>
      <AppButton v-if="done" @click="$emit('close')">تم</AppButton>
      <template v-else>
        <AppButton variant="secondary" :disabled="saving" @click="$emit('close')">إلغاء</AppButton>
        <AppButton :disabled="saving || !segmentId || selected.size === 0" @click="save">
          {{ saving ? 'جارٍ الإضافة...' : `إضافة ${numberText(selected.size)}` }}
        </AppButton>
      </template>
    </template>
  </AppDialog>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppDropdown from '@/components/ui/AppDropdown.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppPagination from '@/components/ui/AppPagination.vue'
import { errorMessage } from '@/composables/useFormErrors'
import { usePagedList } from '@/composables/usePagedList'
import { TONES, numberText } from '@/modules/loyalty/format'
import customerService from '@/modules/sales/services/customer.service'
import service from '@/modules/loyalty/services/loyalty.service'

const PER_REQUEST = 500

const props = defineProps({ segments: { type: Array, required: true } })
const emit = defineEmits(['close', 'saved'])

const segmentId = ref(props.segments.length === 1 ? props.segments[0].id : null)
const searchText = ref('')
const selected = ref(new Set())
const saving = ref(false)
const error = ref('')
const done = ref(null)

const { items, meta, loading, load, search } = usePagedList(customerService.get, () => ({
  search: searchText.value.trim(),
  per_page: 100,
}))
onMounted(() => load())

const isPageSelected = computed(
  () => items.value.length > 0 && items.value.every((item) => selected.value.has(item.id)),
)
const toggle = (id) => {
  if (!selected.value.delete(id)) selected.value.add(id)
}
const togglePage = (isOn) => {
  items.value.forEach((item) =>
    isOn ? selected.value.add(item.id) : selected.value.delete(item.id),
  )
}

const save = async () => {
  error.value = ''
  saving.value = true
  const result = { enrolled: 0, skipped: [] }
  try {
    const ids = [...selected.value]
    for (let start = 0; start < ids.length; start += PER_REQUEST) {
      const part = ids.slice(start, start + PER_REQUEST)
      const { data } = await service.enrollCustomers({
        partner_ids: part,
        segment_id: segmentId.value,
      })
      result.enrolled += data.data.enrolled
      result.skipped.push(...data.data.skipped)
      part.forEach((id) => selected.value.delete(id))
    }
    done.value = result
  } catch (failure) {
    error.value = errorMessage(failure, 'توقفت الإضافة. ما بقي محدداً لم يُضف بعد، حاول مرة أخرى.')
  } finally {
    saving.value = false
    if (result.enrolled > 0) emit('saved')
  }
}
</script>

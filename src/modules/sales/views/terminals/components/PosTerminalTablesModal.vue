<!-- src/modules/sales/views/terminals/components/PosTerminalTablesModal.vue -->
<template>
  <AppDialog
    :model-value="modelValue"
    :title="`إدارة طاولات: ${terminal?.name || ''}`"
    size="4xl"
    border-color="border-primary"
    :loading="submitting"
    @update:model-value="close"
  >
    <div class="space-y-5 text-right" dir="rtl">
      <!-- 1. التوليد السريع بالجملة + إضافة طاولة مفردة -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <!-- أ. التوليد السريع بالجملة -->
        <form
          class="rounded-xl border border-primary/25 bg-primary/5 p-4 space-y-3"
          @submit.prevent="handleBulkGenerate"
        >
          <div class="flex items-center justify-between gap-2">
            <div>
              <h3 class="text-xs font-black text-primary">توليد سريع لعدد طاولات</h3>
              <p class="text-[11px] text-text-muted mt-0.5">
                توليد طاولات متسلسلة بضغطة واحدة (يتخطى الأسماء الموجودة تلقائياً)
              </p>
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div>
              <label class="block text-[11px] font-bold text-text-secondary mb-1">العدد *</label>
              <input
                v-model.number="bulkForm.count"
                type="number"
                min="1"
                max="100"
                required
                class="w-full h-9 px-2.5 rounded-lg bg-surface-card border border-surface-border text-xs font-mono font-bold text-text-primary focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label class="block text-[11px] font-bold text-text-secondary mb-1">البادئة</label>
              <input
                v-model="bulkForm.prefix"
                type="text"
                maxlength="40"
                placeholder="طاولة"
                class="w-full h-9 px-2.5 rounded-lg bg-surface-card border border-surface-border text-xs font-bold text-text-primary focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label class="block text-[11px] font-bold text-text-secondary mb-1">يبدأ من</label>
              <input
                v-model.number="bulkForm.start_number"
                type="number"
                min="1"
                max="1000"
                class="w-full h-9 px-2.5 rounded-lg bg-surface-card border border-surface-border text-xs font-mono font-bold text-text-primary focus:outline-none focus:border-primary"
              />
            </div>

            <div class="col-span-2">
              <label class="block text-[11px] font-bold text-text-secondary mb-1">
                القسم / الصالة (اختياري)
              </label>
              <input
                v-model="bulkForm.section"
                type="text"
                maxlength="80"
                placeholder="مثال: الصالة، العائلات، خارجي..."
                class="w-full h-9 px-2.5 rounded-lg bg-surface-card border border-surface-border text-xs font-bold text-text-primary focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label class="block text-[11px] font-bold text-text-secondary mb-1">المقاعد</label>
              <input
                v-model.number="bulkForm.capacity"
                type="number"
                min="1"
                max="100"
                class="w-full h-9 px-2.5 rounded-lg bg-surface-card border border-surface-border text-xs font-mono font-bold text-text-primary focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div class="flex justify-end">
            <AppButton type="submit" :disabled="submitting">
              {{ submitting ? 'جاري التوليد...' : 'توليد الطاولات الآن' }}
            </AppButton>
          </div>
        </form>

        <!-- ب. إضافة أو تعديل طاولة مفردة -->
        <form
          class="rounded-xl border border-surface-border bg-surface-ground/60 p-4 space-y-3"
          @submit.prevent="handleSaveSingle"
        >
          <div class="flex items-center justify-between gap-2">
            <div>
              <h3 class="text-xs font-black text-text-primary">
                {{ editingTable ? `تعديل الطاولة: ${editingTable.name}` : 'إضافة طاولة مخصصة' }}
              </h3>
              <p class="text-[11px] text-text-muted mt-0.5">
                مثال: VIP 1، حديقة 2، عائلات A
              </p>
            </div>
            <button
              v-if="editingTable"
              type="button"
              class="text-xs font-bold text-danger hover:underline cursor-pointer"
              @click="resetSingleForm"
            >
              إلغاء التعديل
            </button>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div class="col-span-2">
              <label class="block text-[11px] font-bold text-text-secondary mb-1">
                اسم / رقم الطاولة *
              </label>
              <input
                v-model="singleForm.name"
                type="text"
                maxlength="80"
                required
                placeholder="مثال: VIP 1"
                class="w-full h-9 px-2.5 rounded-lg bg-surface-card border border-surface-border text-xs font-bold text-text-primary focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label class="block text-[11px] font-bold text-text-secondary mb-1">الكود</label>
              <input
                v-model="singleForm.code"
                type="text"
                maxlength="30"
                dir="ltr"
                placeholder="T-01"
                class="w-full h-9 px-2.5 rounded-lg bg-surface-card border border-surface-border text-xs font-mono font-bold text-text-primary focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label class="block text-[11px] font-bold text-text-secondary mb-1">القسم</label>
              <input
                v-model="singleForm.section"
                type="text"
                maxlength="80"
                placeholder="الصالة..."
                class="w-full h-9 px-2.5 rounded-lg bg-surface-card border border-surface-border text-xs font-bold text-text-primary focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label class="block text-[11px] font-bold text-text-secondary mb-1">المقاعد</label>
              <input
                v-model.number="singleForm.capacity"
                type="number"
                min="1"
                max="100"
                class="w-full h-9 px-2.5 rounded-lg bg-surface-card border border-surface-border text-xs font-mono font-bold text-text-primary focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label class="block text-[11px] font-bold text-text-secondary mb-1">الترتيب</label>
              <input
                v-model.number="singleForm.sort_order"
                type="number"
                min="0"
                max="10000"
                class="w-full h-9 px-2.5 rounded-lg bg-surface-card border border-surface-border text-xs font-mono font-bold text-text-primary focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div class="flex items-center justify-between gap-2 pt-0.5">
            <label class="inline-flex items-center gap-2 text-xs font-bold text-text-secondary cursor-pointer">
              <input
                v-model="singleForm.is_active"
                type="checkbox"
                class="w-4 h-4 rounded accent-primary cursor-pointer"
              />
              <span>نشطة ومتاحة في الكاشير</span>
            </label>

            <AppButton type="submit" variant="secondary" :disabled="submitting">
              {{ editingTable ? 'حفظ التعديل' : 'إضافة الطاولة' }}
            </AppButton>
          </div>
        </form>
      </div>

      <!-- 2. جدول الطاولات المسجلة على نقطة البيع -->
      <div class="rounded-xl border border-surface-border overflow-hidden">
        <div
          class="px-4 py-2.5 bg-surface-header border-b border-surface-border flex items-center justify-between gap-2"
        >
          <div class="text-xs font-black text-text-primary">
            الطاولات المسجلة ({{ tables.length }})
          </div>
          <button
            type="button"
            class="text-xs font-bold text-primary hover:underline cursor-pointer"
            :disabled="loading"
            @click="fetchTables"
          >
            تحديث القائمة
          </button>
        </div>

        <div v-if="loading && tables.length === 0" class="py-10 text-center text-xs text-text-muted">
          جاري تحميل طاولات نقطة البيع...
        </div>

        <div v-else-if="tables.length === 0" class="py-10 text-center text-xs text-text-muted">
          لا توجد طاولات مسجلة بعد. استخدم «توليد سريع لعدد طاولات» بالأعلى لإنشائها في ثوانٍ.
        </div>

        <div v-else class="max-h-[320px] overflow-y-auto">
          <table class="w-full text-right border-collapse text-xs">
            <thead class="sticky top-0 bg-surface-ground border-b border-surface-border text-text-secondary">
              <tr>
                <th class="p-2.5 w-14 text-center">الترتيب</th>
                <th class="p-2.5">الطاولة</th>
                <th class="p-2.5">القسم / الصالة</th>
                <th class="p-2.5 text-center w-20">المقاعد</th>
                <th class="p-2.5 text-center w-28">الإشغال الحي</th>
                <th class="p-2.5 text-center w-24">الحالة</th>
                <th class="p-2.5 text-left w-28">إجراءات</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-surface-border">
              <tr
                v-for="tbl in tables"
                :key="tbl.id"
                class="hover:bg-surface-ground/50 transition-colors"
              >
                <td class="p-2.5 text-center font-mono text-text-muted">{{ tbl.sort_order }}</td>
                <td class="p-2.5">
                  <div class="flex items-center gap-1.5">
                    <span class="font-extrabold text-text-primary">{{ tbl.name }}</span>
                    <span
                      v-if="tbl.code"
                      class="text-[10px] font-mono px-1.5 py-0.2 rounded bg-surface-ground border border-surface-border text-text-muted"
                      dir="ltr"
                    >
                      {{ tbl.code }}
                    </span>
                  </div>
                </td>
                <td class="p-2.5 text-text-secondary">{{ tbl.section || '---' }}</td>
                <td class="p-2.5 text-center font-mono font-bold text-text-primary">
                  {{ tbl.capacity }}
                </td>
                <td class="p-2.5 text-center">
                  <AppBadge :variant="tbl.is_occupied ? 'warning' : 'success'" size="xs" pill>
                    {{ tbl.is_occupied ? 'مشغولة الآن' : 'متاحة' }}
                  </AppBadge>
                </td>
                <td class="p-2.5 text-center">
                  <AppBadge :variant="tbl.is_active ? 'info' : 'danger'" size="xs" pill>
                    {{ tbl.is_active ? 'نشطة' : 'معطّلة' }}
                  </AppBadge>
                </td>
                <td class="p-2.5">
                  <div class="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      class="px-2 py-1 rounded-md border border-surface-border bg-surface-card hover:border-primary hover:text-primary text-[11px] font-bold cursor-pointer"
                      @click="startEdit(tbl)"
                    >
                      تعديل
                    </button>
                    <button
                      type="button"
                      :disabled="tbl.is_occupied || submitting"
                      class="px-2 py-1 rounded-md border border-danger/30 bg-danger/10 text-danger hover:bg-danger hover:text-white text-[11px] font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      :title="tbl.is_occupied ? 'لا يمكن حذف طاولة مشغولة حالياً' : 'حذف الطاولة'"
                      @click="handleDelete(tbl)"
                    >
                      حذف
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <template #footer>
      <AppButton variant="secondary" @click="close">إغلاق</AppButton>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import posTableService from '@/modules/sales/services/posTable.service'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppBadge from '@/components/ui/AppBadge.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  terminal: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'updated'])

const toast = useToast()

const tables = ref([])
const loading = ref(false)
const submitting = ref(false)
const editingTable = ref(null)

const bulkForm = ref({
  count: 10,
  prefix: 'طاولة',
  start_number: 1,
  section: '',
  capacity: 4,
})

const singleForm = ref({
  name: '',
  code: '',
  section: '',
  capacity: 4,
  sort_order: 0,
  is_active: true,
})

const resetSingleForm = () => {
  editingTable.value = null
  const nextSort =
    tables.value.length > 0
      ? Math.max(...tables.value.map((t) => Number(t.sort_order) || 0)) + 1
      : 1
  singleForm.value = {
    name: '',
    code: '',
    section: '',
    capacity: 4,
    sort_order: nextSort,
    is_active: true,
  }
}

const fetchTables = async () => {
  if (!props.terminal?.id) return
  loading.value = true
  try {
    const res = await posTableService.getByTerminal(props.terminal.id)
    tables.value = res.data?.data || []
    if (!editingTable.value) {
      resetSingleForm()
    }
  } catch (err) {
    toast.error(err.response?.data?.message || 'تعذر تحميل طاولات نقطة البيع.')
  } finally {
    loading.value = false
  }
}

watch(
  [() => props.modelValue, () => props.terminal?.id],
  ([isOpen, terminalId]) => {
    if (isOpen && terminalId) {
      editingTable.value = null
      fetchTables()
    }
  },
  { immediate: true },
)

const handleBulkGenerate = async () => {
  if (!props.terminal?.id || submitting.value) return
  submitting.value = true
  try {
    const res = await posTableService.bulkGenerate(props.terminal.id, {
      count: Number(bulkForm.value.count) || 1,
      prefix: bulkForm.value.prefix?.trim() || 'طاولة',
      start_number: Number(bulkForm.value.start_number) || 1,
      section: bulkForm.value.section?.trim() || null,
      capacity: Number(bulkForm.value.capacity) || 4,
    })
    tables.value = res.data?.data || tables.value
    toast.success(res.data?.message || 'تم توليد الطاولات بنجاح.')
    resetSingleForm()
    emit('updated')
  } catch (err) {
    toast.error(err.response?.data?.message || 'تعذر توليد الطاولات.')
  } finally {
    submitting.value = false
  }
}

const startEdit = (tbl) => {
  editingTable.value = tbl
  singleForm.value = {
    name: tbl.name || '',
    code: tbl.code || '',
    section: tbl.section || '',
    capacity: Number(tbl.capacity) || 4,
    sort_order: Number(tbl.sort_order) || 0,
    is_active: tbl.is_active !== false,
  }
}

const handleSaveSingle = async () => {
  if (!props.terminal?.id || submitting.value) return
  const trimmedName = singleForm.value.name.trim()
  if (!trimmedName) {
    toast.error('يرجى إدخال اسم الطاولة.')
    return
  }

  submitting.value = true
  try {
    const payload = {
      pos_terminal_id: props.terminal.id,
      name: trimmedName,
      code: singleForm.value.code?.trim() || null,
      section: singleForm.value.section?.trim() || null,
      capacity: Number(singleForm.value.capacity) || 4,
      sort_order: Number(singleForm.value.sort_order) || 0,
      is_active: Boolean(singleForm.value.is_active),
    }

    if (editingTable.value?.id) {
      await posTableService.update(editingTable.value.id, payload)
      toast.success('تم تحديث بيانات الطاولة بنجاح.')
    } else {
      await posTableService.create(payload)
      toast.success('تمت إضافة الطاولة بنجاح.')
    }

    resetSingleForm()
    await fetchTables()
    emit('updated')
  } catch (err) {
    const errors = err.response?.data?.errors
    const firstErr = errors ? Object.values(errors)[0]?.[0] : null
    toast.error(firstErr || err.response?.data?.message || 'تعذر حفظ الطاولة.')
  } finally {
    submitting.value = false
  }
}

const handleDelete = async (tbl) => {
  if (!tbl?.id || tbl.is_occupied || submitting.value) return
  submitting.value = true
  try {
    await posTableService.delete(tbl.id)
    toast.success(`تم حذف (${tbl.name}) بنجاح.`)
    if (editingTable.value?.id === tbl.id) {
      resetSingleForm()
    }
    await fetchTables()
    emit('updated')
  } catch (err) {
    toast.error(err.response?.data?.message || 'تعذر حذف الطاولة.')
  } finally {
    submitting.value = false
  }
}

const close = () => {
  if (submitting.value) return
  emit('update:modelValue', false)
}
</script>

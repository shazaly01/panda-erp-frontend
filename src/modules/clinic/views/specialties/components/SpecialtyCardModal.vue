<!-- src/modules/clinic/views/specialties/components/SpecialtyCardModal.vue -->
<!-- إعداد كرت التخصص: أسئلته وقوائم خياراته -->
<template>
  <AppDialog
    :model-value="true"
    :title="`كرت ${specialty.name}`"
    size="4xl"
    @update:model-value="$emit('close')"
  >
    <div class="space-y-5" dir="rtl">
      <p v-if="loading" class="py-10 text-center text-sm font-bold text-text-muted">
        جاري التحميل...
      </p>
      <div v-else-if="loadError" class="p-4 rounded-xl bg-danger/10 space-y-2">
        <p class="text-sm font-bold text-danger">{{ loadError }}</p>
        <AppButton variant="secondary" @click="load">أعد المحاولة</AppButton>
      </div>

      <template v-else>
        <AppSegmented v-model="tab" :options="tabs" />

        <!-- الأسئلة -->
        <template v-if="tab === 'fields'">
          <div
            v-if="card.fields.length === 0 && templates.length > 0"
            class="p-4 rounded-xl bg-primary/10 border border-primary/40 space-y-3"
          >
            <p class="text-sm font-extrabold text-text-primary">ابدأ من كرت جاهز ثم عدّله:</p>
            <div class="flex flex-wrap gap-2">
              <AppButton
                v-for="template in templates"
                :key="template.key"
                variant="secondary"
                :disabled="saving"
                :title="template.fields.join('، ')"
                @click="applyTemplate(template)"
              >
                {{ template.name }}
              </AppButton>
            </div>
          </div>

          <ul
            v-if="card.fields.length > 0"
            class="divide-y divide-surface-border rounded-xl border border-surface-border"
          >
            <li v-for="(field, index) in card.fields" :key="field.id" class="p-3 space-y-3">
              <form
                v-if="editingField?.id === field.id"
                class="space-y-3"
                @submit.prevent="saveField"
              >
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <AppInput
                    :id="`field-label-${field.id}`"
                    v-model="editingField.label"
                    label="السؤال"
                    maxlength="100"
                  />
                  <AppInput
                    :id="`field-english-${field.id}`"
                    v-model="editingField.english_label"
                    label="الاسم بالإنجليزية (اختياري)"
                    maxlength="100"
                    dir="ltr"
                  />
                </div>
                <AppSegmented v-model="editingField.filled_by" :options="fillers" />
                <div class="flex gap-2">
                  <AppButton type="submit" size="sm" :disabled="saving">حفظ</AppButton>
                  <AppButton variant="secondary" size="sm" @click="editingField = null">
                    إلغاء
                  </AppButton>
                </div>
              </form>

              <div v-else class="flex flex-wrap items-center gap-2">
                <div class="min-w-0 flex-1">
                  <p class="text-sm font-extrabold text-text-primary">
                    {{ field.label }}
                    <span v-if="field.english_label" class="text-xs text-text-muted" dir="ltr">
                      {{ field.english_label }}
                    </span>
                  </p>
                  <p class="text-xs font-bold text-text-muted">
                    {{ field.type_label }} • يملؤه
                    {{ field.filled_by === 'doctor' ? 'الطبيب' : 'الاستقبال' }}
                  </p>
                </div>
                <AppButton
                  v-if="field.type === 'choice'"
                  variant="secondary"
                  size="sm"
                  @click="openListOf = openListOf === field.id ? null : field.id"
                >
                  الخيارات ({{ field.terms.length }})
                </AppButton>
                <div class="flex">
                  <button
                    type="button"
                    :disabled="index === 0 || saving"
                    aria-label="لأعلى"
                    :class="iconClass"
                    @click="move(index, -1)"
                  >
                    <ChevronUpIcon class="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    :disabled="index === card.fields.length - 1 || saving"
                    aria-label="لأسفل"
                    :class="iconClass"
                    @click="move(index, 1)"
                  >
                    <ChevronDownIcon class="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="تعديل"
                    :class="iconClass"
                    @click="editingField = { ...field, english_label: field.english_label || '' }"
                  >
                    <PencilSquareIcon class="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="حذف"
                    :disabled="saving"
                    :class="[iconClass, 'text-danger']"
                    @click="askToDelete(field)"
                  >
                    <TrashIcon class="w-4 h-4" />
                  </button>
                </div>
              </div>

              <CardTermList
                v-if="openListOf === field.id"
                :specialty-id="specialty.id"
                :list="{ category: 'field', fieldId: field.id }"
                :terms="field.terms"
              />
            </li>
          </ul>

          <form
            class="p-4 rounded-xl bg-surface-card border border-surface-border space-y-3"
            @submit.prevent="createField"
          >
            <p class="text-sm font-extrabold text-text-primary">سؤال جديد</p>
            <AppInput
              id="new-field-label"
              v-model="newField.label"
              label="السؤال"
              placeholder="مثال: تاريخ الإصابة"
              maxlength="100"
            />
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                v-for="type in types"
                :key="type.value"
                type="button"
                :aria-pressed="newField.type === type.value"
                class="min-h-[42px] rounded-lg border px-2 py-1.5 text-sm font-bold cursor-pointer"
                :class="
                  newField.type === type.value
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-surface-border bg-surface-section text-text-secondary'
                "
                @click="newField.type = type.value"
              >
                {{ type.label }}
              </button>
            </div>
            <AppSegmented v-model="newField.filled_by" :options="fillers" />
            <AppButton type="submit" :disabled="saving || !newField.label.trim()">
              إضافة السؤال
            </AppButton>
          </form>
        </template>

        <!-- القوائم -->
        <template v-else>
          <p
            v-if="tab === 'chronic' || tab === 'alert'"
            class="text-sm font-bold text-text-secondary"
          >
            هذه القائمة مشتركة بين كل التخصصات.
          </p>
          <CardTermList
            :key="tab"
            :specialty-id="specialty.id"
            :list="{ category: tab }"
            :terms="card[tab]"
          />
        </template>
      </template>
    </div>
  </AppDialog>

  <AppConfirmDialog
    v-model="isDeleteOpen"
    title="حذف السؤال"
    :message="`يُحذف (${fieldToDelete?.label || ''}) من الكرت، وتبقى إجاباته في الزيارات السابقة.`"
    confirm-text="حذف"
    confirm-variant="danger"
    @confirmed="deleteField"
  />
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import {
  ChevronDownIcon,
  ChevronUpIcon,
  PencilSquareIcon,
  TrashIcon,
} from '@heroicons/vue/24/outline'
import AppButton from '@/components/ui/AppButton.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppSegmented from '@/components/ui/AppSegmented.vue'
import cardService from '@/modules/clinic/services/specialtyCard.service'
import { useSpecialtyCardStore } from '@/modules/clinic/stores/specialtyCardStore'
import CardTermList from './CardTermList.vue'

const props = defineProps({
  specialty: { type: Object, required: true },
})
defineEmits(['close'])

const toast = useToast()
const cardStore = useSpecialtyCardStore()

const iconClass =
  'w-10 h-10 rounded-lg hover:bg-surface-ground inline-flex items-center justify-center cursor-pointer disabled:opacity-30'
const tabs = [
  { value: 'fields', label: 'الأسئلة' },
  { value: 'complaint', label: 'الشكاوى' },
  { value: 'diagnosis', label: 'التشخيصات' },
  { value: 'chronic', label: 'أمراض مزمنة' },
  { value: 'alert', label: 'الحساسية' },
]
const types = [
  { value: 'choice', label: 'قائمة خيارات' },
  { value: 'date', label: 'تاريخ' },
  { value: 'text', label: 'كتابة حرة' },
  { value: 'pregnancy', label: 'الحمل وآخر دورة' },
]
const fillers = [
  { value: 'reception', label: 'يملؤه الاستقبال' },
  { value: 'doctor', label: 'يملؤه الطبيب' },
]

const tab = ref('fields')
const loading = ref(true)
const loadError = ref('')
const saving = ref(false)
const templates = ref([])
const openListOf = ref(null)
const editingField = ref(null)
const fieldToDelete = ref(null)
const isDeleteOpen = ref(false)
const emptyField = () => ({ label: '', type: 'choice', filled_by: 'reception' })
const newField = ref(emptyField())

const card = computed(() => cardStore.cardOf(props.specialty.id))

const load = async () => {
  loading.value = true
  loadError.value = ''
  try {
    const [response] = await Promise.all([
      cardService.templates(),
      cardStore.loadCard(props.specialty.id),
    ])
    templates.value = response.data.data
  } catch (err) {
    loadError.value = err?.response?.data?.message || 'تعذر تحميل الكرت.'
  } finally {
    loading.value = false
  }
}

onMounted(load)

const run = async (action, message = '') => {
  if (saving.value) return
  saving.value = true
  try {
    await action()
    if (message) toast.success(message)
  } catch (err) {
    toast.error(
      Object.values(err?.response?.data?.errors || {})[0]?.[0] ||
        err?.response?.data?.message ||
        'تعذر الحفظ، أعد المحاولة.',
    )
  } finally {
    saving.value = false
  }
}

const applyTemplate = (template) =>
  run(
    () => cardStore.applyTemplate(props.specialty.id, template.key),
    `أُضيف كرت ${template.name}. راجع الأسئلة والقوائم.`,
  )

const createField = () =>
  run(async () => {
    await cardStore.createField(props.specialty.id, {
      ...newField.value,
      label: newField.value.label.trim(),
    })
    newField.value = emptyField()
  })

const saveField = () =>
  run(async () => {
    const { id, label, english_label, filled_by } = editingField.value
    await cardStore.updateField(props.specialty.id, id, {
      label: label.trim(),
      english_label: english_label.trim() || null,
      filled_by,
    })
    editingField.value = null
  })

const askToDelete = (field) => {
  fieldToDelete.value = field
  isDeleteOpen.value = true
}

const deleteField = () =>
  run(() => cardStore.deleteField(props.specialty.id, fieldToDelete.value.id))

const move = (index, step) =>
  run(async () => {
    const order = card.value.fields.map((field) => field.id)
    order.splice(index + step, 0, order.splice(index, 1)[0])
    const current = Object.fromEntries(card.value.fields.map((f) => [f.id, f.sort_order]))
    for (const [position, id] of order.entries()) {
      if (current[id] !== position + 1) {
        await cardStore.updateField(props.specialty.id, id, { sort_order: position + 1 })
      }
    }
  })
</script>

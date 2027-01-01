<!-- src/modules/clinic/views/specialties/components/CardTermList.vue -->
<!-- قائمة خيارات واحدة: إضافة وتعديل وحذف -->
<template>
  <div class="space-y-3">
    <form class="flex gap-2" @submit.prevent="add">
      <AppInput
        :id="`term-search-${list.category}-${list.fieldId || ''}`"
        v-model="query"
        class="flex-1"
        placeholder="ابحث، أو اكتب خياراً جديداً ثم أضفه..."
        maxlength="150"
      />
      <AppButton type="submit" :disabled="saving || !canAdd">إضافة</AppButton>
    </form>

    <p v-if="shown.length === 0" class="py-6 text-center text-sm font-bold text-text-muted">
      {{ terms.length === 0 ? 'القائمة فارغة.' : 'لا نتيجة. اضغط «إضافة» لحفظه.' }}
    </p>

    <ul v-else class="divide-y divide-surface-border rounded-xl border border-surface-border">
      <li v-for="term in shown" :key="term.id" class="p-2.5">
        <form v-if="editing?.id === term.id" class="space-y-2.5" @submit.prevent="saveEdit">
          <AppInput
            :id="`term-name-${term.id}`"
            v-model="editing.name"
            label="الخيار"
            maxlength="150"
          />
          <AppInput
            :id="`term-keywords-${term.id}`"
            v-model="editing.keywords"
            label="كلمات بحث أخرى (بالإنجليزية أو بأسماء دارجة)"
            maxlength="255"
          />
          <label
            class="flex items-center gap-2 text-sm font-bold text-text-secondary cursor-pointer"
          >
            <input v-model="editing.has_side" type="checkbox" class="w-5 h-5 accent-primary" />
            اسأل عن الجهة: يمين أو يسار
          </label>
          <div class="flex gap-2">
            <AppButton type="submit" size="sm" :disabled="saving">حفظ</AppButton>
            <AppButton variant="secondary" size="sm" @click="editing = null">إلغاء</AppButton>
          </div>
        </form>

        <div v-else class="flex items-center gap-2">
          <div class="min-w-0 flex-1">
            <p class="text-sm font-bold text-text-primary">
              {{ term.name }}
              <span v-if="term.has_side" class="text-xs text-text-muted">(يمين / يسار)</span>
            </p>
            <p v-if="term.keywords" class="text-xs text-text-muted truncate">{{ term.keywords }}</p>
          </div>
          <button
            type="button"
            class="w-10 h-10 rounded-lg text-primary hover:bg-primary/10 inline-flex items-center justify-center cursor-pointer"
            :aria-label="`تعديل ${term.name}`"
            @click="editing = { ...term, keywords: term.keywords || '' }"
          >
            <PencilSquareIcon class="w-4 h-4" />
          </button>
          <button
            type="button"
            :disabled="saving"
            class="w-10 h-10 rounded-lg text-danger hover:bg-danger/10 inline-flex items-center justify-center cursor-pointer"
            :aria-label="`حذف ${term.name}`"
            @click="askToDelete(term)"
          >
            <TrashIcon class="w-4 h-4" />
          </button>
        </div>
      </li>
    </ul>

    <AppConfirmDialog
      v-model="isDeleteOpen"
      title="حذف الخيار"
      :message="`يُحذف (${termToDelete?.name || ''}) من القائمة، ويبقى في الزيارات السابقة.`"
      confirm-text="حذف"
      confirm-variant="danger"
      @confirmed="remove"
    />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useToast } from 'vue-toastification'
import { PencilSquareIcon, TrashIcon } from '@heroicons/vue/24/outline'
import AppButton from '@/components/ui/AppButton.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import AppInput from '@/components/ui/AppInput.vue'
import { normalize, searchTerms } from '@/modules/clinic/card'
import { useSpecialtyCardStore } from '@/modules/clinic/stores/specialtyCardStore'

const props = defineProps({
  specialtyId: { type: Number, required: true },
  list: { type: Object, required: true },
  terms: { type: Array, required: true },
})

const toast = useToast()
const cardStore = useSpecialtyCardStore()

const query = ref('')
const editing = ref(null)
const saving = ref(false)
const termToDelete = ref(null)
const isDeleteOpen = ref(false)

const shown = computed(() =>
  query.value.trim() ? searchTerms(props.terms, query.value) : props.terms,
)
const canAdd = computed(() => {
  const name = normalize(query.value)
  return name.length >= 2 && !props.terms.some((term) => normalize(term.name) === name)
})

const run = async (action) => {
  if (saving.value) return
  saving.value = true
  try {
    await action()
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

const add = () => {
  if (!canAdd.value) return
  run(async () => {
    await cardStore.addTerm(props.specialtyId, props.list, { name: query.value.trim() })
    query.value = ''
  })
}

const saveEdit = () =>
  run(async () => {
    const { id, name, keywords, has_side } = editing.value
    await cardStore.updateTerm(props.specialtyId, props.list, id, {
      name: name.trim(),
      keywords: keywords.trim() || null,
      has_side,
    })
    editing.value = null
  })

const askToDelete = (term) => {
  termToDelete.value = term
  isDeleteOpen.value = true
}

const remove = () =>
  run(() => cardStore.deleteTerm(props.specialtyId, props.list, termToDelete.value.id))
</script>

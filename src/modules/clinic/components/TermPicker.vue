<!-- src/modules/clinic/components/TermPicker.vue -->
<!-- اختيار من قائمة بالضغط: الأكثر استخداماً ظاهر، والبحث من أول حرفين، وإضافة ما ينقص -->
<template>
  <div class="space-y-2">
    <label :for="id" class="flex items-baseline gap-2">
      <span class="text-sm font-extrabold" :class="isDanger ? 'text-danger' : 'text-text-primary'">
        {{ label }}
      </span>
      <span v-if="englishLabel" class="text-xs font-semibold text-text-muted" dir="ltr">
        {{ englishLabel }}
      </span>
    </label>

    <!-- ما اختير -->
    <div v-if="items.length > 0" class="space-y-1.5">
      <div v-for="item in items" :key="item.name" class="flex flex-wrap items-center gap-1.5">
        <span
          class="min-h-11 max-w-full ps-3.5 rounded-xl text-sm font-extrabold inline-flex items-center border"
          :class="
            isDanger
              ? 'bg-danger/10 text-danger border-danger/50'
              : 'bg-primary/10 text-primary border-primary'
          "
        >
          <button
            v-if="hasSide(item)"
            type="button"
            :disabled="disabled"
            class="py-2 text-right cursor-pointer"
            title="تغيير الجهة"
            @click="editingSideOf = item.name"
          >
            {{ item.side ? `${item.name} (${item.side})` : item.name }}
          </button>
          <span v-else class="py-2 break-words min-w-0">{{ item.name }}</span>
          <button
            type="button"
            :disabled="disabled"
            class="w-11 h-11 shrink-0 inline-flex items-center justify-center cursor-pointer"
            :aria-label="`إزالة ${item.name}`"
            @click="remove(item)"
          >
            <XMarkIcon class="w-4 h-4" />
          </button>
        </span>

        <template v-if="isSideAsked(item)">
          <button
            v-for="side in SIDES"
            :key="side"
            type="button"
            :disabled="disabled"
            class="h-11 px-3.5 rounded-xl text-sm font-bold border cursor-pointer"
            :class="
              item.side === side
                ? 'bg-primary text-white border-primary'
                : 'bg-surface-section text-text-secondary border-surface-border hover:border-primary'
            "
            @click="setSide(item, side)"
          >
            {{ side }}
          </button>
        </template>
      </div>
    </div>

    <!-- البحث والإضافة -->
    <input
      :id="id"
      ref="inputRef"
      v-model="query"
      type="text"
      autocomplete="off"
      :disabled="disabled"
      :placeholder="placeholder"
      class="block w-full h-11 rounded-xl px-3.5 bg-surface-section dark:bg-surface-ground/85 border border-surface-border text-sm font-bold text-text-primary placeholder:text-text-muted/70 placeholder:font-normal focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
      @focus="isOpen = true"
      @keydown.enter.prevent="handleEnter"
      @keydown.esc.stop="query = ''"
    />

    <p v-if="isListLoading && cleanQuery" class="text-xs font-bold text-text-muted" role="status">
      جاري تحميل القائمة...
    </p>

    <div
      v-if="(isOpen || !openOnFocus) && (shownTerms.length > 0 || canAddQuery)"
      class="flex flex-wrap gap-1.5"
    >
      <button
        v-for="term in shownTerms"
        :key="term.id"
        type="button"
        :disabled="disabled"
        class="min-h-11 px-3.5 py-1.5 rounded-xl text-sm font-bold text-right bg-surface-card text-text-secondary border border-surface-border hover:border-primary hover:text-text-primary cursor-pointer disabled:opacity-50"
        @click="select(term.name)"
      >
        {{ term.name }}
      </button>

      <template v-if="canAddQuery">
        <button
          v-if="canAddToList"
          type="button"
          :disabled="adding"
          class="min-h-11 px-3.5 py-1.5 rounded-xl text-sm font-extrabold bg-primary/10 text-primary border border-dashed border-primary cursor-pointer disabled:opacity-50"
          @click="addToList"
        >
          + أضف «{{ cleanQuery }}» للقائمة
        </button>
        <button
          type="button"
          class="min-h-11 px-3.5 py-1.5 rounded-xl text-sm font-bold text-text-muted border border-dashed border-surface-border cursor-pointer"
          @click="select(cleanQuery)"
        >
          هذه المرة فقط
        </button>
      </template>

      <button
        v-if="hiddenCount > 0"
        type="button"
        class="min-h-11 px-3 text-sm font-bold text-primary cursor-pointer"
        @click="isExpanded = true"
      >
        المزيد ({{ hiddenCount }})
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { XMarkIcon } from '@heroicons/vue/24/outline'
import { useClinicAuthStore } from '@/modules/clinic/stores/clinicAuthStore'
import { useSpecialtyCardStore } from '@/modules/clinic/stores/specialtyCardStore'
import { SIDES, joinTerms, normalize, parseTerms, searchTerms } from '@/modules/clinic/card'

const MIN_NEW_LENGTH = 2

const props = defineProps({
  id: { type: String, required: true },
  label: { type: String, required: true },
  englishLabel: { type: String, default: '' },
  modelValue: { type: String, default: '' },
  terms: { type: Array, default: () => [] },
  // أين يُحفظ الخيار الجديد: { category, fieldId }
  list: { type: Object, required: true },
  specialtyId: { type: Number, default: null },
  placeholder: { type: String, default: 'ابحث أو اكتب...' },
  quickCount: { type: Number, default: 8 },
  // الخيارات تظهر عند لمس الحقل فقط، حتى لا تطول النماذج
  openOnFocus: { type: Boolean, default: false },
  isDanger: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
})

// submit: ضغط Enter والحقل فارغ، أي انتهى الإدخال
const emit = defineEmits(['update:modelValue', 'submit'])

const toast = useToast()
const clinicAuthStore = useClinicAuthStore()
const cardStore = useSpecialtyCardStore()

const inputRef = ref(null)
const query = ref('')
const isExpanded = ref(false)
const isOpen = ref(false)
const adding = ref(false)
const editingSideOf = ref(null)

const items = computed(() => parseTerms(props.modelValue))
const selectedNames = computed(() => new Set(items.value.map((item) => normalize(item.name))))
const cleanQuery = computed(() =>
  query.value
    .replace(/[،,\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim(),
)

const availableTerms = computed(() => {
  const unselected = props.terms.filter((term) => !selectedNames.value.has(normalize(term.name)))
  return cleanQuery.value ? searchTerms(unselected, cleanQuery.value) : unselected
})
const shownTerms = computed(() =>
  isExpanded.value ? availableTerms.value : availableTerms.value.slice(0, props.quickCount),
)
const hiddenCount = computed(() => availableTerms.value.length - shownTerms.value.length)

const isKnown = computed(() => {
  const name = normalize(cleanQuery.value)
  return selectedNames.value.has(name) || props.terms.some((term) => normalize(term.name) === name)
})
const isListLoading = computed(() => cardStore.isLoading(props.specialtyId))
const canAddQuery = computed(() => cleanQuery.value.length >= MIN_NEW_LENGTH && !isKnown.value)
const canAddToList = computed(
  () =>
    props.specialtyId !== null &&
    // دون القائمة لا نعرف إن كان الخيار موجوداً، فلا يُضاف ناقص أو مكرر
    cardStore.isLoaded(props.specialtyId) &&
    ['clinic.visits.create', 'clinic.visits.update', 'clinic.specialties.update'].some((name) =>
      clinicAuthStore.can(name),
    ),
)

const hasSide = (item) =>
  Boolean(item.side) ||
  props.terms.some((term) => term.has_side && normalize(term.name) === normalize(item.name))
const isSideAsked = (item) => hasSide(item) && (!item.side || editingSideOf.value === item.name)

const update = (nextItems) => emit('update:modelValue', joinTerms(nextItems))

const select = (name) => {
  if (!selectedNames.value.has(normalize(name))) update([...items.value, { name, side: null }])
  query.value = ''
  isExpanded.value = false
}

const remove = (item) => update(items.value.filter((entry) => entry.name !== item.name))

const setSide = (item, side) => {
  editingSideOf.value = null
  update(
    items.value.map((entry) =>
      entry.name === item.name ? { ...entry, side: entry.side === side ? null : side } : entry,
    ),
  )
}

const addToList = async () => {
  const name = cleanQuery.value
  if (adding.value || !name) return
  adding.value = true
  try {
    const term = await cardStore.addTerm(props.specialtyId, props.list, { name })
    select(term.name)
  } catch {
    select(name)
    toast.warning(`اختير «${name}» لهذه الزيارة، وتعذر حفظه في القائمة.`)
  } finally {
    adding.value = false
  }
}

const handleEnter = () => {
  if (!cleanQuery.value) return emit('submit')
  // يبقى المكتوب في الحقل حتى تظهر خياراته
  if (isListLoading.value) return
  if (availableTerms.value.length > 0) return select(availableTerms.value[0].name)
  if (canAddQuery.value) return canAddToList.value ? addToList() : select(cleanQuery.value)
  query.value = ''
}

watch(query, () => {
  isExpanded.value = false
})

defineExpose({ focus: () => inputRef.value?.focus() })
</script>

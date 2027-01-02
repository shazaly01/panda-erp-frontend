<!-- src/modules/studies/views/studies/ItemsTab.vue -->
<!-- الأحجام وكميات بنودها. الأسعار لا تُكتب هنا، تأتي من شاشة الأسعار -->
<template>
  <div class="space-y-5">
    <section class="rounded-xl border border-surface-border bg-surface-section p-4">
      <h3 class="text-sm font-bold text-text-primary">أحجام المشروع</h3>
      <p class="mb-3 text-xs text-text-muted">
        كل حجم برأس مال مختلف، فيجد كل شخص ما يناسب فلوسه. الأصغر أولاً.
      </p>
      <div class="flex flex-wrap items-start gap-3">
        <div v-for="size in form.sizes" :key="size.key" class="w-full sm:w-52">
          <div class="flex items-center gap-1">
            <AppInput
              :id="`size-${size.key}`"
              v-model="size.name"
              class="flex-1"
              placeholder="مثال: 100 كتكوت"
            />
            <button
              type="button"
              class="p-1.5 text-text-muted hover:text-danger"
              aria-label="احذف الحجم"
              @click="askRemoveSize(size)"
            >
              <TrashIcon class="h-5 w-5" />
            </button>
          </div>
          <AppFieldError :message="size.errors.name" />
        </div>
        <AppButton
          variant="secondary"
          size="sm"
          class="h-[42px]"
          :disabled="form.sizes.length >= 10"
          @click="addSize"
        >
          + حجم
        </AppButton>
      </div>
    </section>

    <template v-if="form.sizes.length">
      <p
        v-if="!form.steps.length"
        class="rounded-xl border border-warning/40 bg-warning/5 px-4 py-3 text-sm text-text-primary"
      >
        اكتب خطوات الخطة أولاً حتى تربط بها التكاليف.
        <button
          type="button"
          class="font-bold text-primary hover:underline"
          @click="$emit('go', 'steps')"
        >
          إلى الخطة
        </button>
      </p>

      <ItemsTable
        v-for="section in SECTIONS"
        :key="section.value"
        :section="section"
        :rows="form.items.filter((item) => item.section === section.value)"
        :sizes="form.sizes"
        :steps="steps"
        :options="options"
        :can-create-item="canCreateItem"
        :is-full="form.items.length >= 100"
        @add="addItem($event, section.value)"
        @create="creatingIn = section.value"
        @remove="removeItem"
      />
    </template>
    <p v-else class="py-6 text-center text-sm text-text-muted">
      أضف حجماً واحداً لتكتب بنوده وكمياته.
    </p>
    <ItemFormDialog v-if="creatingIn" @close="creatingIn = ''" @saved="useNewItem" />
    <ConfirmDialog
      v-if="deletingSize"
      title="حذف الحجم"
      :message="`حذف «${deletingSize.name}» وكل الكميات المكتوبة فيه؟`"
      @close="deletingSize = null"
      @done="removeSize(deletingSize)"
    />
  </div>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue'
import { TrashIcon } from '@heroicons/vue/24/outline'
import AppButton from '@/components/ui/AppButton.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'
import AppInput from '@/components/ui/AppInput.vue'
import ConfirmDialog from '@/modules/studies/components/ConfirmDialog.vue'
import ItemFormDialog from '@/modules/studies/components/ItemFormDialog.vue'
import ItemsTable from './ItemsTable.vue'
import { SECTIONS, newItem, newSize } from '@/modules/studies/studyForm'

const form = defineModel('form', { type: Object, required: true })

const props = defineProps({
  items: { type: Array, required: true },
  canCreateItem: { type: Boolean, default: false },
})

const emit = defineEmits(['item-added', 'go'])

const creatingIn = ref('')
const deletingSize = ref(null)

const options = computed(() =>
  props.items.map((item) => ({ ...item, label: `${item.name} (${item.unit})` })),
)
const steps = computed(() =>
  form.value.steps.map((step, index) => ({
    key: step.key,
    label: `${index + 1}. ${step.title || 'خطوة بلا عنوان'}`,
  })),
)

const addSize = async () => {
  const size = newSize()
  form.value.sizes.push(size)
  await nextTick()
  document.getElementById(`size-${size.key}`)?.focus()
}

const hasQuantities = (size) =>
  form.value.items.some((item) => ![null, undefined, ''].includes(item.quantities[size.key]))
const askRemoveSize = (size) => {
  if (hasQuantities(size)) deletingSize.value = size
  else removeSize(size)
}
const removeSize = (size) => {
  deletingSize.value = null
  form.value.sizes = form.value.sizes.filter((item) => item.key !== size.key)
  form.value.items.forEach((item) => delete item.quantities[size.key])
}

const pushItem = async (item, section) => {
  const row = newItem(item, section)
  form.value.items.push(row)
  await nextTick()
  document.getElementById(`quantity-${row.key}-${form.value.sizes[0].key}`)?.focus()
}
const addItem = (id, section) => {
  const item = props.items.find((option) => option.id === id)
  if (item) pushItem(item, section)
}
const useNewItem = (item) => {
  const section = creatingIn.value
  creatingIn.value = ''
  emit('item-added')
  pushItem(item, section)
}
const removeItem = (row) => {
  form.value.items = form.value.items.filter((item) => item.key !== row.key)
}
</script>

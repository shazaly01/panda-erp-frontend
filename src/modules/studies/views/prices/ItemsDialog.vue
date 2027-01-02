<!-- src/modules/studies/views/prices/ItemsDialog.vue -->
<template>
  <AppDialog :model-value="true" title="البنود" size="2xl" @update:model-value="$emit('close')">
    <div class="space-y-4" dir="rtl">
      <div class="flex items-center gap-3">
        <AppInput id="items-search" v-model="searchText" class="flex-1" placeholder="ابحث عن بند" />
        <AppButton v-if="canManage" size="sm" class="h-[42px]" @click="editing = {}">
          + بند جديد
        </AppButton>
      </div>

      <p v-if="!visible.length" class="py-8 text-center text-sm text-text-muted">
        {{ items.length ? 'لا يوجد بند بهذا الاسم.' : 'لا توجد بنود بعد.' }}
      </p>
      <ul v-else class="divide-y divide-surface-border rounded-lg border border-surface-border">
        <li
          v-for="item in visible"
          :key="item.id"
          class="flex items-center justify-between gap-4 px-4 py-2.5"
        >
          <div>
            <p class="text-sm font-bold text-text-primary">{{ item.name }}</p>
            <p class="text-xs text-text-muted">
              {{ item.unit }} · يقدم بعد {{ daysText(item.valid_days) }}
              <template v-if="item.follows_dollar"> · يتبع الدولار</template>
            </p>
          </div>
          <div v-if="canManage" class="flex gap-3 text-xs font-bold">
            <button type="button" class="text-primary hover:underline" @click="editing = item">
              تعديل
            </button>
            <button type="button" class="text-danger hover:underline" @click="deleting = item">
              حذف
            </button>
          </div>
        </li>
      </ul>
    </div>
  </AppDialog>

  <ItemFormDialog
    v-if="editing"
    :item="editing.id ? editing : null"
    @close="editing = null"
    @saved="finish"
  />
  <ConfirmDialog
    v-if="deleting"
    title="حذف البند"
    :message="`حذف «${deleting.name}» وأسعاره من الشاشة؟`"
    :action="() => service.removeItem(deleting.id)"
    @close="deleting = null"
    @done="finish"
  />
</template>

<script setup>
import { computed, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppInput from '@/components/ui/AppInput.vue'
import ConfirmDialog from '@/modules/studies/components/ConfirmDialog.vue'
import ItemFormDialog from '@/modules/studies/components/ItemFormDialog.vue'
import { daysText } from '@/modules/studies/format'
import service from '@/modules/studies/services/prices.service'

const props = defineProps({
  items: { type: Array, required: true },
  canManage: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'changed'])

const searchText = ref('')
const editing = ref(null)
const deleting = ref(null)

const visible = computed(() => {
  const text = searchText.value.trim()
  return text ? props.items.filter((item) => item.name.includes(text)) : props.items
})

const finish = () => {
  editing.value = null
  deleting.value = null
  emit('changed')
}
</script>

<!-- src/modules/studies/views/prices/RegionsDialog.vue -->
<!-- الولايات التي يخدمها التطبيق: المفتوحة وحدها تظهر للناس -->
<template>
  <AppDialog :model-value="true" title="الولايات" size="xl" @update:model-value="$emit('close')">
    <div class="space-y-4" dir="rtl">
      <p class="text-sm text-text-secondary">
        افتح الولاية التي تعرف أسعارها وموردينها. المقفولة لا تظهر في التطبيق.
      </p>
      <ul class="divide-y divide-surface-border rounded-lg border border-surface-border">
        <li v-for="region in regions" :key="region.id" class="px-4 py-2.5">
          <form
            v-if="editing?.id === region.id"
            class="flex items-center gap-2"
            @submit.prevent="rename"
          >
            <AppInput id="region-rename" v-model="editing.name" class="flex-1" />
            <AppButton type="submit" size="sm" :disabled="saving || !editing.name.trim()">
              حفظ
            </AppButton>
            <AppButton type="button" size="sm" variant="secondary" @click="editing = null">
              رجوع
            </AppButton>
          </form>
          <div v-else class="flex items-center justify-between gap-4">
            <span
              class="text-sm font-bold"
              :class="region.is_active ? 'text-text-primary' : 'text-text-muted'"
            >
              {{ region.name }}
            </span>
            <div class="flex items-center gap-3">
              <template v-if="canManage">
                <button
                  type="button"
                  class="text-xs font-bold text-text-muted hover:text-primary hover:underline"
                  @click="editing = { id: region.id, name: region.name }"
                >
                  الاسم
                </button>
                <button
                  v-if="!region.is_active"
                  type="button"
                  class="text-xs font-bold text-text-muted hover:text-danger hover:underline"
                  @click="deleting = region"
                >
                  حذف
                </button>
              </template>
              <button
                type="button"
                role="switch"
                class="min-w-[76px] rounded-full border px-3 py-1.5 text-xs font-bold transition-colors disabled:cursor-not-allowed"
                :class="
                  region.is_active
                    ? 'border-success bg-success/10 text-success'
                    : 'border-surface-border text-text-muted hover:border-primary/70'
                "
                :aria-checked="region.is_active"
                :aria-label="`${region.name}: مفتوحة`"
                :disabled="saving || !canManage"
                @click="toggle(region)"
              >
                {{ region.is_active ? 'مفتوحة' : 'مقفولة' }}
              </button>
            </div>
          </div>
        </li>
      </ul>

      <form v-if="canManage" class="flex items-center gap-2" @submit.prevent="add">
        <AppInput
          id="region-new"
          v-model="newName"
          class="flex-1"
          placeholder="أضف ولاية أو منطقة أخرى"
        />
        <AppButton
          type="submit"
          variant="secondary"
          class="h-[42px]"
          :disabled="saving || !newName.trim()"
        >
          إضافة
        </AppButton>
      </form>
    </div>
  </AppDialog>

  <ConfirmDialog
    v-if="deleting"
    title="حذف الولاية"
    :message="`حذف «${deleting.name}»؟`"
    :action="() => service.removeRegion(deleting.id)"
    @close="deleting = null"
    @done="finishDelete"
  />
</template>

<script setup>
import { ref } from 'vue'
import { useToast } from 'vue-toastification'
import AppButton from '@/components/ui/AppButton.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppInput from '@/components/ui/AppInput.vue'
import ConfirmDialog from '@/modules/studies/components/ConfirmDialog.vue'
import { errorMessage } from '@/composables/useFormErrors'
import service from '@/modules/studies/services/prices.service'

defineProps({
  regions: { type: Array, required: true },
  canManage: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'changed'])

const toast = useToast()
const saving = ref(false)
const editing = ref(null)
const deleting = ref(null)
const newName = ref('')

const run = async (request) => {
  if (saving.value) return false
  saving.value = true
  try {
    const { data } = await request()
    toast.success(data.message)
    emit('changed')
    return true
  } catch (error) {
    toast.error(errorMessage(error))
    return false
  } finally {
    saving.value = false
  }
}

const toggle = (region) =>
  run(() => service.saveRegion({ is_active: !region.is_active }, region.id))

const rename = async () => {
  const { id, name } = editing.value
  if (await run(() => service.saveRegion({ name: name.trim() }, id))) editing.value = null
}

const add = async () => {
  if (await run(() => service.saveRegion({ name: newName.value.trim(), is_active: true }))) {
    newName.value = ''
  }
}

const finishDelete = () => {
  deleting.value = null
  emit('changed')
}
</script>

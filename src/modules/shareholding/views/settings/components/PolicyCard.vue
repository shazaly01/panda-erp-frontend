<!-- src/modules/shareholding/views/settings/components/PolicyCard.vue -->
<!-- نسب توزيع الأرباح: كل تغيير قرار جديد بتاريخ سريانه -->
<template>
  <div>
    <AppCard>
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-base font-bold text-text-primary">نسب توزيع الأرباح</h2>
        <AppButton v-if="can('create')" variant="outline" @click="isEditing = true">
          {{ policies.length ? 'تغيير النسب' : 'تسجيل النسب' }}
        </AppButton>
      </div>

      <p v-if="policies.length === 0" class="text-sm text-text-muted">
        {{ loading ? 'جارٍ التحميل...' : 'لم تُسجَّل نسب التوزيع بعد.' }}
      </p>

      <div v-for="(policy, index) in policies" :key="policy.id" class="mt-4 first-of-type:mt-0">
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p class="text-sm font-bold text-text-primary">
            {{ policy.name }}
            <span class="text-xs font-semibold text-text-muted">
              · من {{ formatDate(policy.effective_from) }} · قرار {{ policy.decision_ref }}
            </span>
          </p>
          <button
            v-if="can('delete') && policy.distributions_count === 0"
            type="button"
            class="text-xs font-bold text-danger hover:underline"
            @click="toDelete = policy"
          >
            حذف
          </button>
        </div>
        <!-- الأحدث مفتوح، والقديم اسمه وتاريخه يكفيان -->
        <CalculationLines v-if="index === 0" :rows="policyRows(policy)" />
      </div>
    </AppCard>
    <PolicyFormDialog
      v-if="isEditing"
      :policy="policies[0] || null"
      @close="isEditing = false"
      @saved="load"
    />
    <AppConfirmDialog
      :model-value="Boolean(toDelete)"
      title="حذف النسب"
      message="لم تُستخدم هذه النسب في أي توزيع، ويمكن حذفها."
      @update:model-value="toDelete = null"
      @confirmed="remove"
    />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { useAuthStore } from '@/stores/authStore'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'
import CalculationLines from '@/components/ui/CalculationLines.vue'
import PolicyFormDialog from './PolicyFormDialog.vue'
import { errorMessage } from '@/composables/useFormErrors'
import { formatDate } from '@/utils/formatters'
import { policyRows } from '@/modules/shareholding/distribution'
import service from '@/modules/shareholding/services/shareholding.service'

const authStore = useAuthStore()
const toast = useToast()
const can = (action) => authStore.can(`shareholding.policies.${action}`)

const policies = ref([])
const loading = ref(true)
const isEditing = ref(false)
const toDelete = ref(null)

const load = async () => {
  try {
    const { data } = await service.policies()
    policies.value = data.data
  } catch (error) {
    toast.error(errorMessage(error, 'تعذر تحميل نسب التوزيع.'))
  } finally {
    loading.value = false
  }
}
onMounted(load)

const remove = async () => {
  const { id } = toDelete.value
  toDelete.value = null
  try {
    const { data } = await service.deletePolicy(id)
    toast.success(data.message)
    await load()
  } catch (error) {
    toast.error(errorMessage(error))
  }
}
</script>

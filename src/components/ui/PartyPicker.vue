<!-- src/components/ui/PartyPicker.vue -->
<!-- اختيار شخص واحد أو حساب واحد بالبحث، ثم عرض اسمه -->
<template>
  <div>
    <span v-if="label" class="mb-1.5 block text-xs font-semibold text-text-muted">{{ label }}</span>
    <div
      v-if="id"
      class="flex items-center justify-between rounded-lg border border-surface-border bg-surface-ground px-3 py-2"
    >
      <span class="text-sm font-bold text-text-primary">{{ name }}</span>
      <button type="button" class="text-xs font-bold text-primary hover:underline" @click="clear">
        تغيير
      </button>
    </div>
    <AccountPartySearchGrid
      v-else
      :allowed-types="types"
      placeholder="ابحث بالاسم أو الكود أو الهاتف"
      @select="choose"
    />
    <AppFieldError :message="error" />
  </div>
</template>

<script setup>
import AccountPartySearchGrid from '@/components/ui/AccountPartySearchGrid.vue'
import AppFieldError from '@/components/ui/AppFieldError.vue'

defineProps({
  id: { type: Number, default: null },
  name: { type: String, default: '' },
  label: { type: String, default: '' },
  types: { type: Array, required: true }, // member | employee | partner | account
  error: { type: String, default: '' },
})

const emit = defineEmits(['update:id', 'update:name', 'select'])

const choose = (party) => {
  emit('update:id', Number(party.party_id ?? party.account_id))
  emit('update:name', party.name)
  emit('select', party)
}

const clear = () => {
  emit('update:id', null)
  emit('update:name', '')
}
</script>

// src/modules/clinic/stores/specialtyCardStore.js
import { defineStore } from 'pinia'
import { ref } from 'vue'
import cardService from '../services/specialtyCard.service'

const MAX_AGE_MS = 10 * 60 * 1000
const EMPTY_CARD = { fields: [], complaint: [], diagnosis: [], chronic: [], alert: [] }

export const useSpecialtyCardStore = defineStore('clinicSpecialtyCard', () => {
  const cards = ref({})
  const loadedAt = {}
  const requests = {}
  const loading = ref({})

  // دون كرت محمّل تبقى الشاشات تعمل بالكتابة الحرة
  const cardOf = (specialtyId) => cards.value[specialtyId] || EMPTY_CARD

  const isLoaded = (specialtyId) => Boolean(cards.value[specialtyId])
  // أول تحميل فقط: التحديث الدوري لا يوقف القوائم المعروضة
  const isLoading = (specialtyId) => !isLoaded(specialtyId) && Boolean(loading.value[specialtyId])

  const setCard = (specialtyId, response) => {
    cards.value = { ...cards.value, [specialtyId]: response.data.data }
    loadedAt[specialtyId] = Date.now()
    return cards.value[specialtyId]
  }

  async function loadCard(specialtyId) {
    return setCard(specialtyId, await cardService.find(specialtyId))
  }

  // للشاشات اليومية: تحميل واحد مشترك، وتعذره لا يوقف العمل
  async function ensureCard(specialtyId) {
    if (!specialtyId || Date.now() - (loadedAt[specialtyId] || 0) < MAX_AGE_MS) return
    if (!requests[specialtyId]) {
      loading.value[specialtyId] = true
      requests[specialtyId] = loadCard(specialtyId)
        .catch(() => {})
        .finally(() => {
          delete requests[specialtyId]
          delete loading.value[specialtyId]
        })
    }
    await requests[specialtyId]
  }

  const applyTemplate = async (specialtyId, template) =>
    setCard(specialtyId, await cardService.applyTemplate(specialtyId, template))

  const createField = async (specialtyId, payload) =>
    setCard(specialtyId, await cardService.createField(specialtyId, payload))

  const updateField = async (specialtyId, fieldId, payload) =>
    setCard(specialtyId, await cardService.updateField(fieldId, payload))

  const deleteField = async (specialtyId, fieldId) =>
    setCard(specialtyId, await cardService.deleteField(fieldId))

  // يعدّل قائمة واحدة داخل الكرت: قائمة سؤال، أو شكوى/تشخيص/مزمن/حساسية
  const changeList = (specialtyId, { category, fieldId }, change) => {
    const card = cardOf(specialtyId)
    const next =
      category === 'field'
        ? {
            ...card,
            fields: card.fields.map((field) =>
              field.id === fieldId ? { ...field, terms: change(field.terms || []) } : field,
            ),
          }
        : { ...card, [category]: change(card[category] || []) }
    cards.value = { ...cards.value, [specialtyId]: next }
  }

  async function addTerm(specialtyId, list, payload) {
    const response = await cardService.createTerm({
      category: list.category,
      specialty_id: specialtyId,
      ...(list.category === 'field' ? { specialty_field_id: list.fieldId } : {}),
      ...payload,
    })
    const term = response.data.data
    changeList(specialtyId, list, (terms) =>
      terms.some((item) => item.id === term.id) ? terms : [term, ...terms],
    )
    return term
  }

  async function updateTerm(specialtyId, list, termId, payload) {
    const response = await cardService.updateTerm(termId, payload)
    changeList(specialtyId, list, (terms) =>
      terms.map((item) => (item.id === termId ? response.data.data : item)),
    )
  }

  async function deleteTerm(specialtyId, list, termId) {
    await cardService.deleteTerm(termId)
    changeList(specialtyId, list, (terms) => terms.filter((item) => item.id !== termId))
  }

  return {
    cards,
    cardOf,
    isLoaded,
    isLoading,
    loadCard,
    ensureCard,
    applyTemplate,
    createField,
    updateField,
    deleteField,
    addTerm,
    updateTerm,
    deleteTerm,
  }
})

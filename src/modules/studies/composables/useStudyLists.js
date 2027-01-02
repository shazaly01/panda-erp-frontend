import { computed, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { errorMessage } from '@/composables/useFormErrors'
import service from '@/modules/studies/services/prices.service'

/** البنود والولايات كما تحتاجها شاشات الموديول */
export function useStudyLists() {
  const toast = useToast()
  const items = ref([])
  const regions = ref([])

  const openRegions = computed(() => regions.value.filter((region) => region.is_active))

  const loadItems = async () => {
    try {
      items.value = (await service.items()).data.data
    } catch (error) {
      toast.error(errorMessage(error, 'تعذر تحميل البنود.'))
    }
  }

  const loadRegions = async () => {
    try {
      regions.value = (await service.regions()).data.data
    } catch (error) {
      toast.error(errorMessage(error, 'تعذر تحميل الولايات.'))
    }
  }

  return { items, regions, openRegions, loadItems, loadRegions }
}

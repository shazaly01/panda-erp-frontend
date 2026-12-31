import { ref } from 'vue'
import service from '@/modules/loyalty/services/loyalty.service'
import { useAuthStore } from '@/stores/authStore'

/**
 * الشرائح والمستويات للاختيار والفلترة. الشاشة تعمل بدونها لو تعذر تحميلها
 */
export function useLoyaltyLists() {
  const authStore = useAuthStore()
  const segments = ref([])
  const levels = ref([])

  const loadSegments = async (params = {}) => {
    try {
      const { data } = await service.segments(params)
      segments.value = data.data
    } catch (error) {
      console.error('تعذر تحميل الشرائح:', error)
    }
  }

  const loadLevels = async () => {
    // المستويات جزء من الإعدادات بصلاحيتها
    if (!authStore.can('loyalty.settings.view')) return
    try {
      const { data } = await service.levels()
      levels.value = data.data
    } catch (error) {
      console.error('تعذر تحميل المستويات:', error)
    }
  }

  return { segments, levels, loadSegments, loadLevels }
}

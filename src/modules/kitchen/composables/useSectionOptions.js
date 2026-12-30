import { computed, ref } from 'vue'
import service from '@/modules/kitchen/services/kitchen.service'

/**
 * أسماء الأقسام للقوائم والفلاتر، ومعها اسم المطعم إن كان للأقسام أكثر من مركز تكلفة
 */
export function useSectionOptions() {
  const rows = ref([])

  const centers = computed(() => [
    ...new Map(
      rows.value.map((item) => [
        item.cost_center_id,
        { id: item.cost_center_id, name: item.cost_center_name },
      ]),
    ).values(),
  ])

  const sections = computed(() =>
    rows.value.map((item) => ({
      ...item,
      label: centers.value.length > 1 ? `${item.name} — ${item.cost_center_name}` : item.name,
    })),
  )

  const loadSections = async () => {
    try {
      const { data } = await service.sectionOptions()
      rows.value = data.data
    } catch (error) {
      // القائمة للاختيار والفلترة فقط، والشاشة تعمل بدونها
      console.error('تعذر تحميل أسماء الأقسام:', error)
    }
  }

  return { sections, centers, loadSections }
}

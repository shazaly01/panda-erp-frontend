// src/modules/guide/guideContent.js
import { useRouter } from 'vue-router'
import { Cog6ToothIcon } from '@heroicons/vue/24/outline'
import { appMenus, systemSettingsMenu } from '@/core/menus'
import { erpModules } from '@/core/menus/modules'
import { canAccessRoute } from '@/core/navigation/accessResolver'
import { useAuthStore } from '@/stores/authStore'
import { useBrandingStore } from '@/stores/brandingStore'

// الإضافة ملف جديد فقط، ويظهر تلقائياً دون تسجيله في مكان آخر:
// content/<الموديول>/<الاسم>.js  شرح عملية واحدة في شاشة واحدة، ومعرّفه «<الموديول>/<الاسم>»
// cycles/<الاسم>.js              دورة ترتّب شروحات موجودة بمعرّفاتها ولا تكرر نصها
//                                 و module فيها يخفيها عمّن لم يفعّل هذا القسم، وفي مرحلة منها يخفي المرحلة وحدها
//                                 و feature في الشرح تفعل مثلها إذا كانت شاشته مشتركة، مثل الكاشير
// content/system لشاشات «إدارة النظام» المشتركة بين الموديولات
const articleFiles = import.meta.glob('./content/*/*.js', { eager: true, import: 'default' })
const cycleFiles = import.meta.glob('./cycles/*.js', { eager: true, import: 'default' })

const guideModules = [
  ...erpModules,
  { key: 'system', label: systemSettingsMenu.name, icon: Cog6ToothIcon },
]

/** شاشات الموديول بترتيب القائمة الجانبية، فيبقى الدليل مطابقاً لها إذا تغيّرت */
function menuScreens(moduleKey) {
  const items =
    moduleKey === 'system'
      ? [systemSettingsMenu]
      : (appMenus[moduleKey] || []).filter((item) => item !== systemSettingsMenu)

  return items.flatMap((item) =>
    item.children
      ? item.children.map((child) => ({ ...child, group: item.name }))
      : [{ ...item, group: '' }],
  )
}

export function useGuide() {
  const router = useRouter()
  const authStore = useAuthStore()
  const branding = useBrandingStore()

  const buildArticle = ([path, article]) => {
    const [, , module, file] = path.split('/')
    const slug = file.replace(/\.js$/, '')
    const moduleLabel = guideModules.find((mod) => mod.key === module)?.label
    const screens = menuScreens(module)
    const order = screens.findIndex(
      (item) =>
        item.routeName === article.screen && (!item.permission || authStore.can(item.permission)),
    )
    const { group = '', name: screenName = '' } = screens[order] || {}
    const menuPath = [...new Set([moduleLabel, group, screenName])].filter(Boolean)

    return {
      ...article,
      id: `${module}/${slug}`,
      module,
      group,
      screenName,
      order,
      menuPath,
      caption: menuPath.join(' ← '),
      to: { name: 'GuideArticle', params: { module, slug } },
      canOpen:
        !branding.isModuleHidden(article.feature) &&
        router.hasRoute(article.screen) &&
        canAccessRoute(router.resolve({ name: article.screen }), authStore),
      // يفتح الشاشة لكنه لا يملك زر العملية نفسها: يُنبَّه بدل أن يظن أن الزر معطل
      isAllowed:
        !article.permission || [article.permission].flat().some((name) => authStore.can(name)),
      extraText: [article.when, ...menuPath, ...article.steps.map((step) => step.text)].join(' '),
    }
  }

  const byId = new Map(
    Object.entries(articleFiles)
      .map(buildArticle)
      .map((article) => [article.id, article]),
  )

  const buildCycle = ([path, cycle]) => {
    const slug = path.split('/').at(-1).replace(/\.js$/, '')
    let number = 0
    const phases = cycle.phases
      .filter((phase) => !branding.isModuleHidden(phase.module))
      .map((phase) => ({
        ...phase,
        steps: phase.steps
          .filter((id) => byId.has(id))
          .map((id) => ({ number: ++number, article: byId.get(id) })),
      }))
    const steps = phases.flatMap((phase) => phase.steps)

    return {
      ...cycle,
      id: `cycle/${slug}`,
      isCycle: true,
      phases,
      steps,
      caption: `دورة كاملة، عدد خطواتها: ${steps.length}`,
      to: { name: 'GuideCycle', params: { slug } },
      extraText: [cycle.when, ...steps.map((step) => step.article.title)].join(' '),
    }
  }

  // الدورة تظهر لمن له خطوة فيها، والخطوات التي ليست له تبقى بأسمائها ليفهم الدورة كاملة
  const cycles = Object.entries(cycleFiles)
    .map(buildCycle)
    .filter((cycle) => !branding.isModuleHidden(cycle.module))
    .filter((cycle) => cycle.steps.some((step) => step.article.canOpen))
    // دورة العمل العامة قبل دورات الأقسام الاختيارية: البيع أولاً ثم الولاء
    .sort((a, b) => Boolean(a.module) - Boolean(b.module))

  // من يبحث عن «مرتبات» يجد أجزاء الدورة أيضاً، وإن لم تُكتب الكلمة في كل جزء
  const cyclesOf = (id) =>
    cycles.filter((cycle) => cycle.steps.some((step) => step.article.id === id))
  // شروحات الشاشة الواحدة بترتيب الدورة: اعتماد المسير قبل صرفه
  const stepNumber = ({ id }) =>
    cyclesOf(id)[0]?.steps.find((step) => step.article.id === id).number ?? 0

  // الموديولات بترتيب الشريط العلوي، فيتبعه البحث أيضاً عند تساوي النتائج
  const moduleOrder = ({ module }) => guideModules.findIndex((mod) => mod.key === module)

  const articles = [...byId.values()]
    .filter((article) => article.canOpen)
    .map((article) => ({
      ...article,
      extraText: [article.extraText, ...cyclesOf(article.id).flatMap((c) => c.keywords)].join(' '),
    }))
    .sort(
      (a, b) =>
        moduleOrder(a) - moduleOrder(b) || a.order - b.order || stepNumber(a) - stepNumber(b),
    )

  const modules = guideModules
    .map((mod) => {
      const own = articles.filter((article) => article.module === mod.key)
      const groups = []
      own.forEach((article) => {
        let group = groups.find((item) => item.name === article.group)
        if (!group) groups.push((group = { name: article.group, screens: [] }))
        let screen = group.screens.find((item) => item.name === article.screenName)
        if (!screen) group.screens.push((screen = { name: article.screenName, articles: [] }))
        screen.articles.push(article)
      })
      return {
        ...mod,
        count: own.length,
        groups,
        cycles: cycles.filter((cycle) =>
          cycle.steps.some((step) => step.article.module === mod.key && step.article.canOpen),
        ),
      }
    })
    .filter((mod) => mod.count > 0)

  return { articles, cycles, modules, cyclesOf, articleById: (id) => byId.get(id) }
}

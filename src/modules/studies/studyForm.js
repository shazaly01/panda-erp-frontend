import { SCENARIOS } from './format'
import { todayString } from '@/utils/dates'

export const SECTIONS = [
  { value: 'setup', label: 'التأسيس', hint: 'يُدفع مرة واحدة في البداية' },
  { value: 'running', label: 'التشغيل', hint: 'يتكرر كل دورة' },
  { value: 'output', label: 'الإنتاج والبيع', hint: 'ما يُباع كل دورة قبل الفاقد' },
]

let lastKey = 0
const newKey = () => ++lastKey

const text = (value) => String(value ?? '').trim()
const number = (value) => (text(value) === '' ? null : Number(value))
const isFilled = (value) => text(value) !== ''

export const newSize = (data = {}) => ({ key: newKey(), id: null, name: '', errors: {}, ...data })

export const newStep = (previous = null) => ({
  key: newKey(),
  title: '',
  details: '',
  phase: previous?.phase || 'setup',
  // تبدأ الخطوة بعد انتهاء التي قبلها
  start_day: previous
    ? (number(previous.start_day) || 1) + (number(previous.duration_days) || 0)
    : 1,
  duration_days: 1,
  errors: {},
})

export const newItem = (item, section) => ({
  key: newKey(),
  item_id: item.id,
  name: item.name,
  unit: item.unit,
  section,
  stepKey: null,
  upfront_percent: 100,
  note: '',
  quantities: {},
  errors: {},
})

export const newRisk = () => ({ key: newKey(), title: '', impact: '', prevention: '', errors: {} })

/** رد الخادم ← نموذج الشاشة. الروابط بالمفاتيح لا بالترتيب، فلا تنكسر عند النقل والحذف */
export function fromStudy(study) {
  const sizes = study.sizes.map((size) => newSize(size))
  const steps = study.steps.map((step) => ({
    ...newStep(),
    ...step,
    details: step.details || '',
  }))

  return {
    name: study.name,
    summary: study.summary || '',
    description: study.description || '',
    cycle_name: study.cycle_name,
    cycle_days: study.cycle_days ?? '',
    setup_days: study.setup_days,
    reserve_percent: study.reserve_percent,
    reviewed_by_name: study.reviewed_by_name || '',
    reviewed_at: study.reviewed_at || '',
    sort_order: study.sort_order,
    region_ids: [...study.region_ids],
    sizes,
    steps,
    items: study.items.map((item) => ({
      ...newItem({ id: item.item_id, name: item.name, unit: item.unit }, item.section),
      stepKey: steps[item.step]?.key ?? null,
      upfront_percent: item.upfront_percent,
      note: item.note || '',
      quantities: Object.fromEntries(
        sizes.map((size, index) => [size.key, item.quantities[index] ?? '']),
      ),
    })),
    scenarios: Object.fromEntries(
      SCENARIOS.map(({ type }) => {
        const saved = study.scenarios.find((scenario) => scenario.type === type)
        return [
          type,
          {
            output_loss_percent: saved?.output_loss_percent ?? '',
            sale_price_percent: saved?.sale_price_percent ?? '',
            cost_percent: saved?.cost_percent ?? '',
            note: saved?.note || '',
            errors: {},
          },
        ]
      }),
    ),
    risks: study.risks.map((risk) => ({ ...newRisk(), ...risk })),
    errors: {},
  }
}

// الصف الذي أُضيف ولم يُكتب فيه شيء لا يُرسل ولا يمنع الحفظ
const usedSteps = (form) =>
  form.steps.filter(
    (step) =>
      isFilled(step.title) ||
      isFilled(step.details) ||
      form.items.some((item) => item.stepKey === step.key),
  )
const usedRisks = (form) =>
  form.risks.filter((risk) => [risk.title, risk.impact, risk.prevention].some(isFilled))
const usedScenarios = (form) =>
  SCENARIOS.map(({ type }) => ({ type, row: form.scenarios[type] })).filter(
    ({ type, row }) =>
      isFilled(row.output_loss_percent) ||
      isFilled(row.note) ||
      (type !== 'expected' && (isFilled(row.sale_price_percent) || isFilled(row.cost_percent))),
  )

export function toPayload(form) {
  const steps = usedSteps(form)

  return {
    name: text(form.name),
    summary: text(form.summary) || null,
    description: text(form.description) || null,
    cycle_name: text(form.cycle_name),
    cycle_days: number(form.cycle_days),
    setup_days: number(form.setup_days),
    reserve_percent: number(form.reserve_percent),
    reviewed_by_name: text(form.reviewed_by_name) || null,
    reviewed_at: form.reviewed_at || null,
    sort_order: number(form.sort_order),
    region_ids: [...form.region_ids],
    sizes: form.sizes.map((size) => ({ id: size.id, name: text(size.name) })),
    steps: steps.map((step) => ({
      title: text(step.title),
      details: text(step.details) || null,
      phase: step.phase,
      start_day: number(step.start_day),
      duration_days: number(step.duration_days),
    })),
    items: form.items.map((item) => {
      const step = steps.findIndex(({ key }) => key === item.stepKey)
      return {
        item_id: item.item_id,
        section: item.section,
        step: step >= 0 ? step : null,
        ...(item.section === 'running' && { upfront_percent: number(item.upfront_percent) }),
        note: text(item.note) || null,
        quantities: form.sizes.map((size) => number(item.quantities[size.key])),
      }
    }),
    scenarios: usedScenarios(form).map(({ type, row }) => ({
      type,
      output_loss_percent: number(row.output_loss_percent) ?? 0,
      sale_price_percent: type === 'expected' ? 0 : (number(row.sale_price_percent) ?? 0),
      cost_percent: type === 'expected' ? 0 : (number(row.cost_percent) ?? 0),
      note: text(row.note) || null,
    })),
    risks: usedRisks(form).map((risk) => ({
      title: text(risk.title),
      impact: text(risk.impact),
      prevention: text(risk.prevention),
    })),
  }
}

const TAB_OF = {
  sizes: 'items',
  items: 'items',
  steps: 'steps',
  scenarios: 'scenarios',
  risks: 'risks',
}

const isWhole = (value, min, max) =>
  Number.isInteger(Number(value)) && Number(value) >= min && Number(value) <= max
const isPercent = (value, min = 0, max = 100) =>
  /^-?\d+(\.\d{1,2})?$/.test(text(value)) && Number(value) >= min && Number(value) <= max

export function clearErrors(form) {
  const rows = [...form.sizes, ...form.steps, ...form.items, ...form.risks]
  ;[form, ...rows, ...Object.values(form.scenarios)].forEach((row) => (row.errors = {}))
}

/**
 * يكتب كل خطأ تحت حقله قبل الإرسال
 * @returns {string|null} تبويب أول خطأ
 */
export function validate(form) {
  clearErrors(form)
  const tabs = []
  const check = (isValid, tab, row, field, message) => {
    if (isValid || row.errors[field]) return
    row.errors[field] = message
    tabs.push(tab)
  }
  const basic = (isValid, field, message) => check(isValid, 'basics', form, field, message)

  basic(isFilled(form.name), 'name', 'اسم الدراسة مطلوب.')
  basic(text(form.summary).length <= 300, 'summary', 'اختصر الملخص إلى 300 حرف.')
  basic(isFilled(form.cycle_name), 'cycle_name', 'اكتب اسم الدورة.')
  basic(
    !isFilled(form.cycle_days) || isWhole(form.cycle_days, 1, 730),
    'cycle_days',
    'اكتب عدد أيام صحيحاً بين 1 و730.',
  )
  basic(
    isFilled(form.setup_days) && isWhole(form.setup_days, 0, 730),
    'setup_days',
    'اكتب عدد أيام بين 0 و730.',
  )
  basic(
    isFilled(form.reserve_percent) && isPercent(form.reserve_percent),
    'reserve_percent',
    'اكتب نسبة بين 0 و100.',
  )
  basic(
    !form.reviewed_at || form.reviewed_at <= todayString(),
    'reviewed_at',
    'تاريخ المراجعة لا يكون في المستقبل.',
  )
  basic(
    isFilled(form.sort_order) && isWhole(form.sort_order, 0, 999),
    'sort_order',
    'اكتب رقماً بين 0 و999.',
  )

  usedSteps(form).forEach((step) => {
    const isDay = (value) => isFilled(value) && isWhole(value, 1, 1500)
    check(isFilled(step.title), 'steps', step, 'title', 'اكتب عنوان الخطوة.')
    check(isDay(step.start_day), 'steps', step, 'start_day', 'اكتب رقم اليوم.')
    check(isDay(step.duration_days), 'steps', step, 'duration_days', 'اكتب عدد الأيام.')
  })

  form.sizes.forEach((size) =>
    check(isFilled(size.name), 'items', size, 'name', 'اكتب اسم الحجم أو احذفه.'),
  )
  form.items.forEach((item) => {
    const isValid = form.sizes.every(
      (size) =>
        !isFilled(item.quantities[size.key]) ||
        /^\d{1,7}(\.\d{1,3})?$/.test(text(item.quantities[size.key])),
    )
    check(isValid, 'items', item, 'quantities', 'الكمية رقم، وبعد الفاصلة ثلاث خانات فقط.')
    check(
      item.section !== 'running' ||
        (isFilled(item.upfront_percent) && isPercent(item.upfront_percent)),
      'items',
      item,
      'upfront_percent',
      'نسبة ما يُدفع قبل أول بيع بين 0 و100.',
    )
  })

  usedScenarios(form).forEach(({ row }) => {
    check(
      isPercent(row.output_loss_percent || 0),
      'scenarios',
      row,
      'output_loss_percent',
      'اكتب نسبة بين 0 و100.',
    )
    ;['sale_price_percent', 'cost_percent'].forEach((field) =>
      check(
        isPercent(row[field] || 0, -100, 500),
        'scenarios',
        row,
        field,
        'النقص حتى 100%، والزيادة حتى 500%.',
      ),
    )
  })

  usedRisks(form).forEach((risk) => {
    check(isFilled(risk.title), 'risks', risk, 'title', 'اكتب الخطر.')
    check(isFilled(risk.impact), 'risks', risk, 'impact', 'اكتب ماذا يحصل لو وقع.')
    check(isFilled(risk.prevention), 'risks', risk, 'prevention', 'اكتب كيف يتفاداه.')
  })

  return tabs[0] || null
}

/**
 * أخطاء الخادم تحت حقولها. ترتيبها ترتيب ما أُرسل
 * @returns {{ tab: string|null, others: string[] }}
 */
export function showServerErrors(form, errors) {
  const sent = {
    sizes: form.sizes,
    steps: usedSteps(form),
    items: form.items,
    scenarios: usedScenarios(form).map(({ row }) => row),
    risks: usedRisks(form),
  }
  let tab = null
  const others = []

  Object.entries(errors).forEach(([path, messages]) => {
    const message = [].concat(messages)[0]
    const [list, index, field] = path.split('.')
    const row = field && sent[list]?.[Number(index)]
    if (row) {
      row.errors[field] = message
      tab ||= TAB_OF[list]
    } else if (!index && list in form && !TAB_OF[list]) {
      form.errors[list] = message
      tab ||= 'basics'
    } else {
      others.push(...[].concat(messages))
    }
  })

  return { tab, others }
}

/** ما ينقص كل تبويب قبل النشر. الحكم النهائي للخادم في تبويب المراجعة */
export function missingByTab(form, hasPhoto) {
  const pick = (checks) =>
    Object.entries(checks)
      .filter(([, isMissing]) => isMissing)
      .map(([label]) => label)
  const steps = usedSteps(form)
  const inSection = (section) => form.items.filter((item) => item.section === section)

  return {
    basics: pick({
      الملخص: !isFilled(form.summary),
      الصورة: !hasPhoto,
      'مدة الدورة': !isFilled(form.cycle_days),
      'اسم المختص': !isFilled(form.reviewed_by_name),
      الولايات: !form.region_ids.length,
    }),
    steps: pick({ 'خطوات الخطة': !steps.length }),
    items: pick({
      'حجم واحد على الأقل': !form.sizes.length,
      'بنود التشغيل': !inSection('running').length,
      'ما يُنتج ويُباع': !inSection('output').length,
      'بعض الكميات': form.items.some((item) =>
        form.sizes.some((size) => !isFilled(item.quantities[size.key])),
      ),
      'ربط كل بند تكلفة بخطوة': form.items.some(
        (item) => item.section !== 'output' && !steps.some((step) => step.key === item.stepKey),
      ),
    }),
    scenarios: pick({
      'الاحتمالات الأربعة': usedScenarios(form).length < SCENARIOS.length,
    }),
    risks: pick({ 'خطر واحد على الأقل': !usedRisks(form).length }),
  }
}

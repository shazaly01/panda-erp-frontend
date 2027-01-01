// src/utils/cutoutImage.js

const OUTPUT_SIDE = 640
const MAX_WORKING_SIDE = 1600
const MIN_PERSON_WIDTH = 280
/** أطول من هذا بالنسبة إلى العرض = صورة بالجسم كاملاً، فنأخذ أعلاها حتى لا يصغر الوجه */
const MAX_HEIGHT_RATIO = 1.15
/** دونها النقطة شبه مختفية: بقايا من إزالة الخلفية */
const VISIBLE_ALPHA = 40
/** سطر فيه نقاط أقل من هذه النسبة شوائب متناثرة لا جزء من الشخص */
const MIN_LINE_SHARE = 0.01
const MIN_TRANSPARENT_SHARE = 0.08

export class CutoutError extends Error {}

const firstAndLast = (counts, minimum) => {
  const first = counts.findIndex((count) => count >= minimum)
  const last = counts.findLastIndex((count) => count >= minimum)
  return [first, last]
}

/** حدود الشخص داخل الصورة، ونسبة ما حوله من شفافية */
const measurePerson = ({ data, width, height }) => {
  const rows = new Array(height).fill(0)
  const columns = new Array(width).fill(0)
  let visible = 0

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < VISIBLE_ALPHA) continue
      rows[y]++
      columns[x]++
      visible++
    }
  }

  const [top, bottom] = firstAndLast(rows, Math.max(2, width * MIN_LINE_SHARE))
  const [left, right] = firstAndLast(columns, Math.max(2, height * MIN_LINE_SHARE))
  return {
    top,
    left,
    width: right - left + 1,
    height: bottom - top + 1,
    isEmpty: top === -1 || left === -1,
    transparentShare: 1 - visible / (width * height),
  }
}

const toBlob = (canvas) => new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.9))

/**
 * يجهّز صورة شخص بخلفية شفافة: يقص الفراغ حوله، ويضعه في مربع من الصدر إلى أعلى ملاصقاً لأسفله،
 * فيظهر كل الأطباء بحجم متقارب مهما اختلفت صورهم.
 * @param {File} file
 * @param {string} name اسم الملف الناتج دون الامتداد
 * @returns {Promise<File>}
 * @throws {CutoutError} برسالة عربية تُعرض كما هي
 */
export async function prepareCutout(file, name = 'photo') {
  let bitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new CutoutError('تعذّر فتح الصورة. استخدم صورة بصيغة PNG أو WebP.')
  }

  const workingScale = Math.min(1, MAX_WORKING_SIDE / Math.max(bitmap.width, bitmap.height))
  const working = document.createElement('canvas')
  working.width = Math.round(bitmap.width * workingScale)
  working.height = Math.round(bitmap.height * workingScale)
  const workingContext = working.getContext('2d', { willReadFrequently: true })
  workingContext.drawImage(bitmap, 0, 0, working.width, working.height)
  bitmap.close()

  const person = measurePerson(workingContext.getImageData(0, 0, working.width, working.height))
  if (person.isEmpty) throw new CutoutError('الصورة فارغة.')
  if (person.transparentShare < MIN_TRANSPARENT_SHARE) {
    throw new CutoutError('خلفية الصورة غير شفافة. أزل الخلفية أولاً ثم ارفعها بصيغة PNG.')
  }
  if (person.width < MIN_PERSON_WIDTH) {
    throw new CutoutError('الصورة صغيرة وستظهر غير واضحة. اختر صورة أكبر.')
  }

  const sourceHeight = Math.min(person.height, Math.round(person.width * MAX_HEIGHT_RATIO))
  const scale = Math.min(OUTPUT_SIDE / person.width, OUTPUT_SIDE / sourceHeight)
  const width = person.width * scale
  const height = sourceHeight * scale

  const output = document.createElement('canvas')
  output.width = OUTPUT_SIDE
  output.height = OUTPUT_SIDE
  const context = output.getContext('2d')
  context.imageSmoothingQuality = 'high'
  context.drawImage(
    working,
    person.left,
    person.top,
    person.width,
    sourceHeight,
    (OUTPUT_SIDE - width) / 2,
    OUTPUT_SIDE - height,
    width,
    height,
  )

  // متصفح لا يكتب WebP يعيد PNG، وكلاهما يحمل الشفافية
  const blob = await toBlob(output)
  if (!blob) throw new CutoutError('تعذّر تجهيز الصورة. جرّب متصفحاً آخر.')
  const extension = blob.type === 'image/webp' ? 'webp' : 'png'
  return new File([blob], `${name}.${extension}`, { type: blob.type })
}

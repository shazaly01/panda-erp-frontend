// src/utils/shrinkImage.js

const MAX_SIDE = 2000
const JPEG_QUALITY = 0.82

/**
 * تصغير صورة الكاميرا قبل رفعها، مع بقاء الكتابة اليدوية مقروءة.
 * إذا تعذر على المتصفح فتح الصورة تعود كما هي، والخادم يتحقق من نوعها وحجمها.
 * @param {File} file
 * @param {string} name اسم الملف الناتج دون الامتداد
 * @param {number} maxSide أطول ضلع بالبكسل
 * @returns {Promise<File>}
 */
export async function shrinkImage(file, name = 'photo', maxSide = MAX_SIDE) {
  let bitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    // صيغة لا يفهمها المتصفح
    return file
  }

  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY))
  return blob ? new File([blob], `${name}.jpg`, { type: 'image/jpeg' }) : file
}

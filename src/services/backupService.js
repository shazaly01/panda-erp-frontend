// src/services/backupService.js
import apiClient from './apiClient'

const resource = '/backups'
const LONG_OPERATION_TIMEOUT = 600000 // 10 دقائق لتطابق مهلة الـ Backend

export default {
  /**
   * جلب قائمة كافة النسخ الاحتياطية لقاعدة البيانات الحالية
   */
  getAll() {
    return apiClient.get(resource)
  },

  /**
   * إنشاء نسخة احتياطية جديدة يدوياً مع التدوير التلقائي
   */
  create() {
    return apiClient.post(
      resource,
      {},
      {
        timeout: LONG_OPERATION_TIMEOUT,
      },
    )
  },

  /**
   * طلب رابط تحميل موقّع مؤقت (Relative Signed URL) للتحميل المباشر من المتصفح
   */
  getDownloadUrl(fileName) {
    return apiClient.get(`${resource}/download-url`, {
      params: {
        file_name: fileName,
      },
    })
  },

  /**
   * تركيب رابط التحميل الموقّع النهائي بما يتوافق مع بيئة التطوير (WAMP/Serve) والإنتاج (Nginx)
   */
  resolveSignedDownloadUrl(signedUrl) {
    if (!signedUrl) {
      throw new Error('لم يتم استلام رابط التحميل الموقّع من السيرفر.')
    }

    if (/^https?:\/\//i.test(signedUrl)) {
      return signedUrl
    }

    const apiBaseUrl = import.meta.env.VITE_API_URL || ''
    let targetOrigin = window.location.origin

    if (/^https?:\/\//i.test(apiBaseUrl)) {
      targetOrigin = new URL(apiBaseUrl).origin
    }

    return new URL(signedUrl, targetOrigin).toString()
  },

  /**
   * استعادة قاعدة البيانات من ملف نسخة محفوظ على السيرفر
   */
  restore(fileName) {
    return apiClient.post(
      `${resource}/restore`,
      { file_name: fileName },
      {
        timeout: LONG_OPERATION_TIMEOUT,
      },
    )
  },

  /**
   * رفع ملف نسخة احتياطية خارجي (.sql.gz أو .sql) واستعادته مع تتبع نسبة الرفع
   */
  uploadRestore(file, onUploadProgress) {
    const formData = new FormData()
    formData.append('backup_file', file)

    return apiClient.post(`${resource}/upload-restore`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: LONG_OPERATION_TIMEOUT,
      onUploadProgress,
    })
  },

  /**
   * حذف ملف نسخة احتياطية نهائياً من السيرفر
   */
  delete(fileName) {
    return apiClient.delete(resource, {
      params: {
        file_name: fileName,
      },
    })
  },
}

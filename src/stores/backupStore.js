// src/stores/backupStore.js
import { defineStore } from 'pinia'
import backupService from '@/services/backupService'

function formatBytes(bytes) {
  const value = Number(bytes) || 0
  if (value <= 0) return '0 B'

  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let size = value
  let unitIndex = 0

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024
    unitIndex++
  }

  return `${Number(size.toFixed(2))} ${units[unitIndex]}`
}

export const useBackupStore = defineStore('backup', {
  state: () => ({
    backups: [],
    loading: false,
    creating: false,
    restoring: false,
    restoringFile: null,
    uploading: false,
    uploadProgress: 0,
    downloadingFile: null,
    deletingFile: null,
  }),

  getters: {
    /**
     * يشير إلى وجود عملية حرجة نشطة تتطلب تعطيل العمليات المتعارضة في الواجهة
     */
    isBusy: (state) =>
      state.creating || state.restoring || state.uploading || Boolean(state.deletingFile),

    totalCount: (state) => state.backups.length,

    latestBackup: (state) => (state.backups.length > 0 ? state.backups[0] : null),

    totalSizeFormatted: (state) => {
      const totalBytes = state.backups.reduce((sum, item) => sum + (Number(item.bytes) || 0), 0)
      return formatBytes(totalBytes)
    },
  },

  actions: {
    /**
     * استخراج رسالة خطأ واضحة من استجابة Laravel (422 / 409 / 404 / 500)
     */
    extractErrorMessage(error, fallbackMessage) {
      const responseData = error?.response?.data

      if (responseData?.errors && typeof responseData.errors === 'object') {
        const firstKey = Object.keys(responseData.errors)[0]
        const firstErrors = responseData.errors[firstKey]
        if (Array.isArray(firstErrors) && firstErrors.length > 0) {
          return firstErrors[0]
        }
      }

      if (responseData?.message) {
        return responseData.message
      }

      if (error?.message) {
        return error.message
      }

      return fallbackMessage
    },

    /**
     * جلب قائمة النسخ الاحتياطية مع تطبيع المفتاح id للتوافق مع AppTable
     */
    async fetchBackups() {
      this.loading = true
      try {
        const response = await backupService.getAll()
        const rawList = Array.isArray(response?.data?.data) ? response.data.data : []

        this.backups = rawList.map((item) => ({
          ...item,
          id: item.name,
        }))
      } catch (error) {
        console.error('Failed to fetch backups', error)
        throw error
      } finally {
        this.loading = false
      }
    },

    /**
     * إنشاء نسخة احتياطية جديدة وتحديث القائمة فوراً
     */
    async createBackup() {
      this.creating = true
      try {
        const response = await backupService.create()
        await this.fetchBackups()
        return response.data
      } catch (error) {
        console.error('Failed to create backup', error)
        throw error
      } finally {
        this.creating = false
      }
    },

    /**
     * تحميل ملف نسخة احتياطية عبر رابط موقّع مؤقت دون استهلاك ذاكرة المتصفح
     */
    async downloadBackup(fileName) {
      this.downloadingFile = fileName
      try {
        const response = await backupService.getDownloadUrl(fileName)
        const signedUrl = response?.data?.data?.url
        const resolvedUrl = backupService.resolveSignedDownloadUrl(signedUrl)

        const link = document.createElement('a')
        link.href = resolvedUrl
        link.setAttribute('download', fileName)
        link.setAttribute('rel', 'noopener noreferrer')
        link.style.display = 'none'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)

        return true
      } catch (error) {
        console.error('Failed to download backup', error)
        throw error
      } finally {
        this.downloadingFile = null
      }
    },

    /**
     * استعادة قاعدة البيانات من نسخة محفوظة على السيرفر
     */
    async restoreBackup(fileName) {
      this.restoring = true
      this.restoringFile = fileName
      try {
        const response = await backupService.restore(fileName)
        return response.data
      } catch (error) {
        console.error('Failed to restore backup', error)
        throw error
      } finally {
        this.restoring = false
        this.restoringFile = null
      }
    },

    /**
     * رفع ملف نسخة احتياطية خارجي واستعادته مع تتبع نسبة الرفع
     */
    async uploadAndRestore(file) {
      this.uploading = true
      this.restoring = true
      this.uploadProgress = 0

      try {
        const onUploadProgress = (progressEvent) => {
          if (progressEvent.total && progressEvent.total > 0) {
            this.uploadProgress = Math.min(
              100,
              Math.round((progressEvent.loaded * 100) / progressEvent.total),
            )
          }
        }

        const response = await backupService.uploadRestore(file, onUploadProgress)
        return response.data
      } catch (error) {
        console.error('Failed to upload and restore backup', error)
        throw error
      } finally {
        this.uploading = false
        this.restoring = false
        this.uploadProgress = 0
      }
    },

    /**
     * حذف ملف نسخة احتياطية من السيرفر وتحديث القائمة محلياً
     */
    async deleteBackup(fileName) {
      this.deletingFile = fileName
      try {
        const response = await backupService.delete(fileName)
        this.backups = this.backups.filter((item) => item.name !== fileName)
        return response.data
      } catch (error) {
        console.error('Failed to delete backup', error)
        throw error
      } finally {
        this.deletingFile = null
      }
    },
  },
})

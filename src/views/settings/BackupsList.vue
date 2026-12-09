<!-- src/views/backups/BackupsList.vue -->
<template>
  <div class="space-y-6">
    <!-- الترويسة الرئيسية -->
    <div class="dashboard-luminous-hero p-6">
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div class="flex items-start gap-4">
          <div
            class="dashboard-icon-gem w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
          >
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4"
              />
            </svg>
          </div>
          <div>
            <h1 class="text-2xl font-extrabold text-text-primary">إدارة النسخ الاحتياطي</h1>
            <p class="text-sm text-text-secondary mt-1">
              نسخ احتياطي مضغوط لقاعدة البيانات مع تدوير تلقائي وحماية التراجع الفوري عند الاستعادة
            </p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <AppButton
            variant="secondary"
            size="sm"
            @click="handleRefresh"
            :disabled="loading || isBusy"
          >
            <svg
              class="w-4 h-4 ml-1.5"
              :class="{ 'animate-spin': loading }"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            <span>تحديث</span>
          </AppButton>

          <AppButton
            v-if="authStore.can('backup.restore')"
            variant="outline"
            size="sm"
            @click="openUploadDialog"
            :disabled="isBusy"
          >
            <svg class="w-4 h-4 ml-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
              />
            </svg>
            <span>رفع واستعادة نسخة</span>
          </AppButton>

          <AppButton
            v-if="authStore.can('backup.create')"
            variant="primary"
            size="sm"
            @click="handleCreateBackup"
            :disabled="isBusy"
          >
            <svg
              v-if="creating"
              class="animate-spin w-4 h-4 ml-1.5"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                class="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                stroke-width="4"
              />
              <path
                class="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <svg
              v-else
              class="w-4 h-4 ml-1.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 4v16m8-8H4"
              />
            </svg>
            <span>{{ creating ? 'جاري إنشاء النسخة...' : 'إنشاء نسخة احتياطية' }}</span>
          </AppButton>
        </div>
      </div>
    </div>

    <!-- بطاقات الملخص السريع -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div
        class="dashboard-luminous-card rounded-xl p-4 flex items-center justify-between"
        style="--accent-rgb: 234, 88, 12"
      >
        <div>
          <p class="text-xs font-semibold text-text-muted">إجمالي النسخ المحفوظة</p>
          <p class="text-2xl font-extrabold text-text-primary mt-1">{{ totalCount }}</p>
        </div>
        <div
          class="w-10 h-10 rounded-lg bg-primary/15 text-primary flex items-center justify-center"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
            />
          </svg>
        </div>
      </div>

      <div
        class="dashboard-luminous-card rounded-xl p-4 flex items-center justify-between"
        style="--accent-rgb: 16, 185, 129"
      >
        <div class="min-w-0">
          <p class="text-xs font-semibold text-text-muted">تاريخ أحدث نسخة</p>
          <p class="text-lg font-extrabold text-text-primary mt-1 truncate" dir="ltr">
            {{ latestBackup ? latestBackup.date : 'لا توجد نسخ بعد' }}
          </p>
        </div>
        <div
          class="w-10 h-10 rounded-lg bg-success/15 text-success flex items-center justify-center shrink-0"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
      </div>

      <div
        class="dashboard-luminous-card rounded-xl p-4 flex items-center justify-between"
        style="--accent-rgb: 14, 165, 233"
      >
        <div>
          <p class="text-xs font-semibold text-text-muted">إجمالي المساحة المستخدمة</p>
          <p class="text-2xl font-extrabold text-text-primary mt-1" dir="ltr">
            {{ totalSizeFormatted }}
          </p>
        </div>
        <div class="w-10 h-10 rounded-lg bg-info/15 text-info flex items-center justify-center">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z"
            />
          </svg>
        </div>
      </div>
    </div>

    <!-- جدول النسخ الاحتياطية -->
    <AppCard>
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div class="w-full sm:max-w-xs">
          <AppInput
            id="backup-search"
            v-model="searchQuery"
            placeholder="بحث باسم الملف أو التاريخ..."
          />
        </div>

        <div class="text-xs font-semibold text-text-muted">
          عرض {{ filteredBackups.length }} من أصل {{ totalCount }} نسخة
        </div>
      </div>

      <AppTable
        :headers="tableHeaders"
        :items="filteredBackups"
        :is-loading="loading"
        :row-clickable="false"
      >
        <template #cell-name="{ item }">
          <div class="flex items-center gap-2">
            <span
              class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-primary/10 text-primary"
              dir="ltr"
            >
              .sql.gz
            </span>
            <span class="font-mono text-sm font-semibold text-text-primary" dir="ltr">
              {{ item.name }}
            </span>
          </div>
        </template>

        <template #cell-size="{ item }">
          <span dir="ltr" class="text-text-primary font-semibold">{{ item.size }}</span>
        </template>

        <template #cell-date="{ item }">
          <span dir="ltr" class="text-text-muted font-medium">{{ item.date }}</span>
        </template>

        <template #cell-actions="{ item }">
          <div class="flex items-center justify-end gap-1.5 min-h-[36px]">
            <!-- زر التحميل الموقّع -->
            <button
              v-if="authStore.can('backup.download')"
              type="button"
              @click.stop="handleDownload(item)"
              :disabled="downloadingFile === item.name || restoring"
              class="p-2 rounded-lg text-success hover:bg-success/10 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title="تحميل النسخة الاحتياطية"
            >
              <svg
                v-if="downloadingFile === item.name"
                class="animate-spin w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  class="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  stroke-width="4"
                />
                <path
                  class="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              <svg v-else class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
            </button>

            <!-- زر الاستعادة من السيرفر -->
            <button
              v-if="authStore.can('backup.restore')"
              type="button"
              @click.stop="openRestoreDialog(item)"
              :disabled="isBusy"
              class="p-2 rounded-lg text-warning hover:bg-warning/10 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title="استعادة قاعدة البيانات من هذه النسخة"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
                />
              </svg>
            </button>

            <!-- زر الحذف -->
            <button
              v-if="authStore.can('backup.delete')"
              type="button"
              @click.stop="openDeleteDialog(item)"
              :disabled="isBusy"
              class="p-2 rounded-lg text-danger hover:bg-danger/10 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title="حذف النسخة نهائياً"
            >
              <svg
                v-if="deletingFile === item.name"
                class="animate-spin w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  class="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  stroke-width="4"
                />
                <path
                  class="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              <svg v-else class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fill-rule="evenodd"
                  d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z"
                  clip-rule="evenodd"
                />
              </svg>
            </button>
          </div>
        </template>
      </AppTable>
    </AppCard>

    <!-- نافذة تأكيد حذف نسخة احتياطية -->
    <AppConfirmDialog
      v-model="isDeleteDialogOpen"
      title="تأكيد حذف النسخة الاحتياطية"
      :message="`هل أنت متأكد من حذف النسخة '${backupToDelete?.name}' نهائياً من السيرفر؟ لا يمكن التراجع عن هذا الإجراء.`"
      @confirmed="deleteSelectedBackup"
    />

    <!-- نافذة تأكيد الاستعادة من السيرفر -->
    <AppDialog
      v-model="isRestoreDialogOpen"
      title="استعادة قاعدة البيانات"
      size="lg"
      border-color="border-warning"
      :loading="restoring"
      @close="resetRestoreDialog"
    >
      <div class="space-y-4">
        <div
          class="p-4 rounded-xl border border-warning/40 bg-warning/10 text-text-primary space-y-2"
        >
          <div class="flex items-center gap-2 font-bold text-warning">
            <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <span>تنبيه هام قبل الاستعادة</span>
          </div>
          <p class="text-sm text-text-secondary leading-relaxed">
            سيتم استبدال كافة بيانات قاعدة البيانات الحالية ببيانات النسخة المحددة أدناه. يقوم
            النظام تلقائياً بأخذ نسخة طوارئ مؤقتة قبل الاستبدال والتراجع إليها فور حدوث أي خطأ فني.
          </p>
        </div>

        <div
          v-if="backupToRestore"
          class="p-3.5 rounded-xl bg-surface-ground border border-surface-border flex flex-col gap-1.5 text-sm"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-text-muted">اسم الملف:</span>
            <span class="font-mono font-bold text-text-primary truncate" dir="ltr">
              {{ backupToRestore.name }}
            </span>
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-text-muted">تاريخ الإنشاء:</span>
            <span class="font-semibold text-text-primary" dir="ltr">
              {{ backupToRestore.date }}
            </span>
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-text-muted">الحجم:</span>
            <span class="font-semibold text-text-primary" dir="ltr">
              {{ backupToRestore.size }}
            </span>
          </div>
        </div>

        <!-- حالة التنفيذ الجارية -->
        <div
          v-if="restoring"
          class="p-4 rounded-xl bg-primary/10 border border-primary/30 flex items-center gap-3 text-sm text-text-primary"
        >
          <svg class="animate-spin w-5 h-5 text-primary shrink-0" fill="none" viewBox="0 0 24 24">
            <circle
              class="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              stroke-width="4"
            />
            <path
              class="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
          <span>جاري استعادة قاعدة البيانات وتحديث الجداول... يرجى عدم إغلاق هذه الصفحة.</span>
        </div>

        <label
          v-else
          class="flex items-start gap-2.5 cursor-pointer select-none p-2 rounded-lg hover:bg-surface-ground/60 transition-colors"
        >
          <input
            v-model="restoreConfirmed"
            type="checkbox"
            class="mt-1 w-4 h-4 accent-primary rounded cursor-pointer"
          />
          <span class="text-sm font-medium text-text-primary">
            أدرك أن هذه العملية ستستبدل البيانات الحالية بالكامل وأوافق على بدء الاستعادة.
          </span>
        </label>
      </div>

      <template #footer>
        <AppButton variant="outline" size="sm" @click="closeRestoreDialog" :disabled="restoring">
          إلغاء
        </AppButton>
        <AppButton
          variant="warning"
          size="sm"
          @click="confirmRestoreBackup"
          :disabled="!restoreConfirmed || restoring"
        >
          {{ restoring ? 'جاري الاستعادة...' : 'تأكيد الاستعادة الآن' }}
        </AppButton>
      </template>
    </AppDialog>

    <!-- نافذة رفع واستعادة نسخة خارجية من جهاز المستخدم -->
    <AppDialog
      v-model="isUploadDialogOpen"
      title="رفع واستعادة نسخة احتياطية خارجية"
      size="lg"
      border-color="border-primary"
      :loading="uploading || restoring"
      @close="resetUploadDialog"
    >
      <div class="space-y-4">
        <div
          class="p-3.5 rounded-xl border border-warning/40 bg-warning/10 text-xs text-text-secondary leading-relaxed"
        >
          يمكنك رفع ملف نسخة احتياطية بصيغة <strong dir="ltr">.sql.gz</strong> أو
          <strong dir="ltr">.sql</strong> (بحد أقصى 500 ميجابايت). سيتم التحقق من سلامة الملف أولاً
          وأخذ نسخة طوارئ تلقائية قبل استبدال قاعدة البيانات الحالية.
        </div>

        <!-- منطقة السحب والإفلات / اختيار الملف -->
        <div
          @dragover.prevent="isDragging = true"
          @dragleave.prevent="isDragging = false"
          @drop.prevent="handleFileDrop"
          @click="triggerFilePicker"
          :class="[
            'border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer',
            isDragging
              ? 'border-primary bg-primary/10'
              : 'border-surface-border hover:border-primary/70 bg-surface-ground/50',
            uploading || restoring ? 'pointer-events-none opacity-60' : '',
          ]"
        >
          <input
            ref="fileInputRef"
            type="file"
            accept=".sql,.gz,.sql.gz"
            class="hidden"
            @change="handleFileSelect"
          />

          <svg
            class="w-10 h-10 mx-auto text-primary mb-2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>

          <p class="text-sm font-bold text-text-primary">
            اسحب ملف النسخة الاحتياطية وأفلته هنا، أو اضغط لاختياره
          </p>
          <p class="text-xs text-text-muted mt-1" dir="ltr">.sql.gz / .sql</p>
        </div>

        <!-- تفاصيل الملف المختار -->
        <div
          v-if="selectedUploadFile"
          class="p-3.5 rounded-xl bg-surface-ground border border-surface-border flex items-center justify-between gap-3"
        >
          <div class="min-w-0">
            <p class="text-sm font-mono font-bold text-text-primary truncate" dir="ltr">
              {{ selectedUploadFile.name }}
            </p>
            <p class="text-xs text-text-muted mt-0.5" dir="ltr">
              {{ formatClientFileSize(selectedUploadFile.size) }}
            </p>
          </div>
          <button
            v-if="!uploading && !restoring"
            type="button"
            @click="clearSelectedUploadFile"
            class="text-xs font-bold text-danger hover:underline shrink-0 cursor-pointer"
          >
            إزالة
          </button>
        </div>

        <!-- شريط تقدم الرفع والاستعادة -->
        <div v-if="uploading || restoring" class="space-y-2">
          <div class="flex items-center justify-between text-xs font-semibold text-text-primary">
            <span>
              {{
                uploadProgress < 100
                  ? 'جاري رفع ملف النسخة إلى السيرفر...'
                  : 'اكتمل الرفع، جاري فحص الملف واستعادة قاعدة البيانات...'
              }}
            </span>
            <span class="font-mono" dir="ltr">{{ uploadProgress }}%</span>
          </div>
          <div class="w-full h-2.5 bg-surface-ground rounded-full overflow-hidden">
            <div
              class="h-full bg-primary transition-all duration-200 rounded-full"
              :style="{ width: `${uploadProgress}%` }"
            />
          </div>
          <p class="text-xs text-text-muted">يرجى عدم إغلاق المتصفح حتى اكتمال العملية بالكامل.</p>
        </div>

        <!-- تأكيد الاستعادة -->
        <label
          v-else-if="selectedUploadFile"
          class="flex items-start gap-2.5 cursor-pointer select-none p-2 rounded-lg hover:bg-surface-ground/60 transition-colors"
        >
          <input
            v-model="uploadConfirmed"
            type="checkbox"
            class="mt-1 w-4 h-4 accent-primary rounded cursor-pointer"
          />
          <span class="text-sm font-medium text-text-primary">
            أوافق على رفع هذا الملف واستبدال قاعدة البيانات الحالية بمحتواه.
          </span>
        </label>
      </div>

      <template #footer>
        <AppButton
          variant="outline"
          size="sm"
          @click="closeUploadDialog"
          :disabled="uploading || restoring"
        >
          إلغاء
        </AppButton>
        <AppButton
          variant="danger"
          size="sm"
          @click="confirmUploadAndRestore"
          :disabled="!selectedUploadFile || !uploadConfirmed || uploading || restoring"
        >
          {{ uploading || restoring ? 'جاري التنفيذ...' : 'رفع واستعادة الآن' }}
        </AppButton>
      </template>
    </AppDialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from 'vue-toastification'
import { useBackupStore } from '@/stores/backupStore'
import { useAuthStore } from '@/stores/authStore'

import AppTable from '@/components/ui/AppTable.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppCard from '@/components/ui/AppCard.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppDialog from '@/components/ui/AppDialog.vue'
import AppConfirmDialog from '@/components/ui/AppConfirmDialog.vue'

const MAX_UPLOAD_BYTES = 500 * 1024 * 1024 // 500 MB

const backupStore = useBackupStore()
const authStore = useAuthStore()
const toast = useToast()

const {
  backups,
  loading,
  creating,
  restoring,
  uploading,
  uploadProgress,
  downloadingFile,
  deletingFile,
  isBusy,
  totalCount,
  latestBackup,
  totalSizeFormatted,
} = storeToRefs(backupStore)

const searchQuery = ref('')

const tableHeaders = computed(() => [
  { key: 'name', label: 'اسم الملف' },
  { key: 'size', label: 'الحجم' },
  { key: 'date', label: 'تاريخ الإنشاء' },
  { key: 'actions', label: 'الإجراءات', class: 'text-left' },
])

const filteredBackups = computed(() => {
  const term = searchQuery.value.trim().toLowerCase()
  if (!term) return backups.value

  return backups.value.filter(
    (item) =>
      String(item.name || '')
        .toLowerCase()
        .includes(term) ||
      String(item.date || '')
        .toLowerCase()
        .includes(term),
  )
})

const loadBackups = async () => {
  try {
    await backupStore.fetchBackups()
  } catch (error) {
    toast.error(backupStore.extractErrorMessage(error, 'حدث خطأ أثناء جلب قائمة النسخ الاحتياطية.'))
  }
}

onMounted(() => {
  loadBackups()
})

const handleRefresh = () => {
  loadBackups()
}

// --- إنشاء نسخة احتياطية ---
const handleCreateBackup = async () => {
  try {
    toast.info('جاري إنشاء النسخة الاحتياطية المضغوطة... يرجى الانتظار.')
    const res = await backupStore.createBackup()
    toast.success(res?.message || 'تم إنشاء النسخة الاحتياطية بنجاح.')
  } catch (error) {
    toast.error(backupStore.extractErrorMessage(error, 'فشل إنشاء النسخة الاحتياطية.'))
  }
}

// --- التحميل عبر الرابط الموقّع المؤقت ---
const handleDownload = async (item) => {
  if (downloadingFile.value) {
    toast.warning('جاري تجهيز تحميل ملف آخر، يرجى الانتظار لحظة.')
    return
  }

  try {
    await backupStore.downloadBackup(item.name)
    toast.success(`بدأ تحميل النسخة '${item.name}'.`)
  } catch (error) {
    toast.error(backupStore.extractErrorMessage(error, `فشل تحميل الملف '${item.name}'.`))
  }
}

// --- حذف نسخة احتياطية ---
const isDeleteDialogOpen = ref(false)
const backupToDelete = ref(null)

const openDeleteDialog = (item) => {
  backupToDelete.value = item
  isDeleteDialogOpen.value = true
}

const deleteSelectedBackup = async () => {
  if (!backupToDelete.value) return

  const targetName = backupToDelete.value.name
  try {
    const res = await backupStore.deleteBackup(targetName)
    toast.success(res?.message || `تم حذف النسخة '${targetName}' بنجاح.`)
  } catch (error) {
    toast.error(backupStore.extractErrorMessage(error, 'حدث خطأ أثناء محاولة حذف النسخة.'))
  } finally {
    isDeleteDialogOpen.value = false
    backupToDelete.value = null
  }
}

// --- الاستعادة من السيرفر ---
const isRestoreDialogOpen = ref(false)
const backupToRestore = ref(null)
const restoreConfirmed = ref(false)

const openRestoreDialog = (item) => {
  backupToRestore.value = item
  restoreConfirmed.value = false
  isRestoreDialogOpen.value = true
}

const resetRestoreDialog = () => {
  if (restoring.value) return
  backupToRestore.value = null
  restoreConfirmed.value = false
}

const closeRestoreDialog = () => {
  if (restoring.value) return
  isRestoreDialogOpen.value = false
  resetRestoreDialog()
}

const confirmRestoreBackup = async () => {
  if (!backupToRestore.value || !restoreConfirmed.value || restoring.value) return

  try {
    const res = await backupStore.restoreBackup(backupToRestore.value.name)
    toast.success(res?.message || 'تمت استعادة قاعدة البيانات بنجاح. جاري تحديث النظام...')
    isRestoreDialogOpen.value = false
    resetRestoreDialog()

    // إعادة تحميل الصفحة لضمان تحديث كافة الصلاحيات والبيانات المخزنة من القاعدة المستعادة
    window.setTimeout(() => {
      window.location.reload()
    }, 1400)
  } catch (error) {
    toast.error(backupStore.extractErrorMessage(error, 'تعذرت استعادة قاعدة البيانات.'))
  }
}

// --- رفع واستعادة نسخة خارجية ---
const isUploadDialogOpen = ref(false)
const fileInputRef = ref(null)
const selectedUploadFile = ref(null)
const uploadConfirmed = ref(false)
const isDragging = ref(false)

const openUploadDialog = () => {
  resetUploadDialog()
  isUploadDialogOpen.value = true
}

const resetUploadDialog = () => {
  if (uploading.value || restoring.value) return
  selectedUploadFile.value = null
  uploadConfirmed.value = false
  isDragging.value = false
  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
}

const closeUploadDialog = () => {
  if (uploading.value || restoring.value) return
  isUploadDialogOpen.value = false
  resetUploadDialog()
}

const triggerFilePicker = () => {
  if (uploading.value || restoring.value) return
  fileInputRef.value?.click()
}

const validateAndSetUploadFile = (file) => {
  if (!file) return

  const lowerName = file.name.toLowerCase()
  const isAllowedExtension = lowerName.endsWith('.sql.gz') || lowerName.endsWith('.sql')

  if (!isAllowedExtension) {
    toast.error('صيغة الملف غير مدعومة؛ يرجى اختيار ملف ينتهي بـ .sql.gz أو .sql فقط.')
    return
  }

  if (file.size <= 0) {
    toast.error('الملف المختار فارغ ولا يحتوي على بيانات.')
    return
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    toast.error('حجم الملف يتجاوز الحد الأقصى المسموح به (500 ميجابايت).')
    return
  }

  selectedUploadFile.value = file
  uploadConfirmed.value = false
}

const handleFileSelect = (event) => {
  const file = event.target?.files?.[0]
  validateAndSetUploadFile(file)
}

const handleFileDrop = (event) => {
  isDragging.value = false
  if (uploading.value || restoring.value) return

  const file = event.dataTransfer?.files?.[0]
  validateAndSetUploadFile(file)
}

const clearSelectedUploadFile = () => {
  selectedUploadFile.value = null
  uploadConfirmed.value = false
  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
}

const confirmUploadAndRestore = async () => {
  if (!selectedUploadFile.value || !uploadConfirmed.value || uploading.value || restoring.value) {
    return
  }

  try {
    const res = await backupStore.uploadAndRestore(selectedUploadFile.value)
    toast.success(res?.message || 'تم رفع واستعادة قاعدة البيانات بنجاح. جاري تحديث النظام...')
    isUploadDialogOpen.value = false
    resetUploadDialog()

    window.setTimeout(() => {
      window.location.reload()
    }, 1400)
  } catch (error) {
    toast.error(
      backupStore.extractErrorMessage(error, 'فشلت عملية رفع واستعادة النسخة الاحتياطية.'),
    )
  }
}

const formatClientFileSize = (bytes) => {
  const value = Number(bytes) || 0
  if (value <= 0) return '0 B'

  const units = ['B', 'KB', 'MB', 'GB']
  let size = value
  let index = 0

  while (size >= 1024 && index < units.length - 1) {
    size /= 1024
    index++
  }

  return `${Number(size.toFixed(2))} ${units[index]}`
}
</script>

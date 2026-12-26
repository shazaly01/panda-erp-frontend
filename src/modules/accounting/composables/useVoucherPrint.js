import { useRouter } from 'vue-router'

// فتح صفحة طباعة سند القبض أو الصرف
export function useVoucherPrint() {
  const router = useRouter()

  return (voucherId) => {
    window.open(router.resolve({ name: 'VoucherPrint', params: { id: voucherId } }).href, '_blank')
  }
}

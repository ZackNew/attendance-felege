interface Toast {
  id: number
  type: 'success' | 'error' | 'info'
  message: string
}

const toasts = ref<Toast[]>([])
let _id = 0

export function useToast() {
  function show(message: string, type: Toast['type'] = 'success') {
    const id = ++_id
    toasts.value.push({ id, type, message })
    setTimeout(() => { toasts.value = toasts.value.filter(t => t.id !== id) }, 3500)
  }
  function success(message: string) { show(message, 'success') }
  function error(message: string)   { show(message, 'error') }
  function info(message: string)    { show(message, 'info') }
  function remove(id: number)       { toasts.value = toasts.value.filter(t => t.id !== id) }

  return { toasts: readonly(toasts), success, error, info, remove }
}

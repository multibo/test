/**
 * Runs a server function from a button or form: tracks a busy flag, refreshes the route data afterwards so every
 * screen shows the new state, and turns failures into a toast with the server's message.
 */
import { useRouter } from '@tanstack/react-router'
import { useCallback, useState } from 'react'

import type { IconName } from '@/components/icons'
import { useToast } from '@/components/shell'

export function errorText(e: unknown) {
  if (e instanceof Error && e.message && e.message.length < 300) return e.message
  return 'Something went wrong. Please try again.'
}

export function useAction() {
  const router = useRouter()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const run = useCallback(
    async <T>(fn: () => Promise<T>, opts: { success?: string; icon?: IconName; refresh?: boolean; onError?: (message: string) => void } = {}): Promise<T | undefined> => {
      setBusy(true)
      try {
        const result = await fn()
        if (opts.refresh !== false) await router.invalidate()
        if (opts.success) toast(opts.success, opts.icon)
        return result
      } catch (e) {
        const msg = errorText(e)
        if (opts.onError) opts.onError(msg)
        else toast(msg, 'alert')
        return undefined
      } finally {
        setBusy(false)
      }
    },
    [router, toast],
  )
  return { run, busy }
}

/** Wraps form fields into FormData for server functions that take files. */
export function formData(fields: Record<string, string | Blob | Blob[] | undefined>) {
  const fd = new FormData()
  for (const [k, v] of Object.entries(fields)) {
    if (v === undefined) continue
    if (Array.isArray(v)) v.forEach((b) => fd.append(k, b))
    else fd.append(k, v)
  }
  return fd
}

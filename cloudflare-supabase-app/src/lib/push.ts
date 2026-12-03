/**
 * Phone notifications (web push). Turning them on subscribes this browser and saves the subscription on the server,
 * so every in-app notice (rent reminders, payment confirmations, repair updates) also arrives on the lock screen.
 */
import { useCallback, useEffect, useState } from 'react'

import { getPushKey, removePushSubscription, savePushSubscription } from './session.functions'

export type PushState = 'loading' | 'unsupported' | 'needs-install' | 'blocked' | 'off' | 'on'

function base64ToBytes(b64: string) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

async function registration() {
  const existing = await navigator.serviceWorker.getRegistration()
  return existing ?? navigator.serviceWorker.register('/sw.js')
}

export function usePush() {
  const [state, setState] = useState<PushState>('loading')

  const check = useCallback(async () => {
    if (typeof window === 'undefined') return
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      // iPhones only allow notifications once the app is on the Home Screen.
      setState(isIos() && !isStandalone() ? 'needs-install' : 'unsupported')
      return
    }
    if (Notification.permission === 'denied') return setState('blocked')
    try {
      const reg = await navigator.serviceWorker.getRegistration()
      const sub = await reg?.pushManager.getSubscription()
      setState(sub && Notification.permission === 'granted' ? 'on' : 'off')
    } catch {
      setState('off')
    }
  }, [])

  useEffect(() => {
    void check()
  }, [check])

  /** Must be called from a tap (browsers only ask for permission after a user gesture). */
  const enable = useCallback(async () => {
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') {
      setState(permission === 'denied' ? 'blocked' : 'off')
      return false
    }
    const reg = await registration()
    await navigator.serviceWorker.ready
    const { publicKey } = await getPushKey()
    let sub = await reg.pushManager.getSubscription()
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64ToBytes(publicKey) })
    const json = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } }
    await savePushSubscription({ data: { endpoint: json.endpoint, keys: json.keys } })
    setState('on')
    return true
  }, [])

  const disable = useCallback(async () => {
    const reg = await navigator.serviceWorker.getRegistration()
    const sub = await reg?.pushManager.getSubscription()
    if (sub) {
      await removePushSubscription({ data: { endpoint: sub.endpoint } }).catch(() => {})
      await sub.unsubscribe().catch(() => false)
    }
    setState('off')
  }, [])

  return { state, enable, disable }
}

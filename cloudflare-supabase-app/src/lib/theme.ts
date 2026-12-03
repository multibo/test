import { useEffect, useState } from 'react'

export type Theme = 'auto' | 'light' | 'dark'

/** Same storage key and behaviour as the pOS owner app, read by /theme-boot.js before first paint. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>('auto')
  useEffect(() => {
    try {
      const t = JSON.parse(localStorage.getItem('pos.display') || '{}').theme
      if (t === 'light' || t === 'dark') setTheme(t)
    } catch {
      /* ignore */
    }
  }, [])
  function apply(t: Theme) {
    setTheme(t)
    const root = document.documentElement
    if (t === 'auto') root.removeAttribute('data-theme')
    else root.setAttribute('data-theme', t)
    try {
      const saved = JSON.parse(localStorage.getItem('pos.display') || '{}')
      localStorage.setItem('pos.display', JSON.stringify({ ...saved, theme: t }))
    } catch {
      /* ignore */
    }
  }
  return [theme, apply] as const
}

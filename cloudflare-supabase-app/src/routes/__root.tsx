import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'

import { AuthLinkHandler } from '@/components/auth-link'
import { NotFoundPage } from '@/components/error-pages'
import { ToastProvider } from '@/components/shell'
import { I18nProvider } from '@/lib/i18n'
import { currentLang } from '@/lib/lang.functions'

import '../styles.css'

const siteName = 'pOS Tenant · Rent, repairs and receipts'
const siteDescription =
  'The pOS app for tenants: pay rent from any UPI app, track repairs, download receipts and read your lease, with a smart assistant that knows your tenancy.'

export const Route = createRootRoute({
  /** UI language for this request (cookie), so the first render is already in the right language. */
  beforeLoad: () => ({ lang: currentLang() }),
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content' },
      { title: siteName },
      { name: 'description', content: siteDescription },
      { name: 'theme-color', content: '#f2f2f7', media: '(prefers-color-scheme: light)' },
      { name: 'theme-color', content: '#000000', media: '(prefers-color-scheme: dark)' },
      { name: 'color-scheme', content: 'light dark' },
      { name: 'apple-mobile-web-app-capable', content: 'yes' },
      { name: 'mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-title', content: 'pOS Tenant' },
      { name: 'format-detection', content: 'telephone=no' },
      { property: 'og:title', content: siteName },
      { property: 'og:description', content: siteDescription },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: 'pOS Tenant' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
    links: [
      { rel: 'icon', href: '/favicon.ico', sizes: '16x16 32x32 48x48' },
      { rel: 'icon', href: '/icons/favicon.svg', type: 'image/svg+xml' },
      { rel: 'apple-touch-icon', href: '/icons/apple-touch-icon.png' },
      { rel: 'manifest', href: '/manifest.webmanifest' },
      { rel: 'preload', href: '/assets/inter-latin-wght-normal-Dx4kXJAl.woff2', as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' },
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFoundPage,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  const { lang } = Route.useRouteContext()
  return (
    <html lang={lang === 'hi' ? 'hi-IN' : 'en-IN'} suppressHydrationWarning>
      <head>
        {/* Applies the saved light/dark theme before first paint (same file as the pOS owner app). */}
        <script src="/theme-boot.js" />
        <HeadContent />
      </head>
      <body>
        <I18nProvider initial={lang}>
          <ToastProvider>
            <AuthLinkHandler />
            <div className="app">{children}</div>
          </ToastProvider>
        </I18nProvider>
        <Scripts />
        {/* Offline support: caches the app shell and static files (never personal data). */}
        <script src="/sw-register.js" defer />
      </body>
    </html>
  )
}

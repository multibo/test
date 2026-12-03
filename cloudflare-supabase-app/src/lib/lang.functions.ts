import { createIsomorphicFn } from '@tanstack/react-start'
import { getCookie } from '@tanstack/react-start/server'

import { LANG_COOKIE, type Lang, readLangCookie } from './i18n'

/** The UI language from the `pos.lang` cookie: read from the request on the server, from `document.cookie` in the browser. */
export const currentLang = createIsomorphicFn()
  .server((): Lang => (getCookie(LANG_COOKIE) === 'hi' ? 'hi' : 'en'))
  .client((): Lang => readLangCookie(document.cookie))

/**
 * TanStack Start entry options. One global middleware turns server-function errors into messages people can act on:
 * `UserError`s and form validation messages pass through, anything unexpected is logged and replaced with a generic
 * message so database or provider details never reach the browser.
 */
import { createCsrfMiddleware, createMiddleware, createStart } from '@tanstack/react-start'

import { isUserError, validationMessage } from './server/errors'

const friendlyErrors = createMiddleware({ type: 'function' }).server(async ({ next }) => {
  try {
    return await next()
  } catch (e) {
    if (e instanceof Response || isUserError(e)) throw e
    if (e && typeof e === 'object' && ('isNotFound' in e || 'isRedirect' in e)) throw e
    const v = validationMessage(e)
    if (v) throw new Error(v)
    console.error('Server function failed:', e)
    throw new Error('Something went wrong on our side. Please try again in a moment.')
  }
})

const csrf = createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === 'serverFn' })

export const startInstance = createStart(() => ({
  requestMiddleware: [csrf],
  functionMiddleware: [friendlyErrors],
}))

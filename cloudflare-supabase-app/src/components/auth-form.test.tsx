import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const auth = vi.hoisted(() => ({
  resetPasswordForEmail: vi.fn(),
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
}))

vi.mock('@/lib/supabase-browser', () => ({
  getSupabaseBrowserClient: () => ({ auth }),
}))

import { AuthForm } from './auth-form'

describe('AuthForm with Supabase Auth', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    auth.signUp.mockResolvedValue({ data: { session: null, user: null }, error: null })
  })

  it('creates an account with profile metadata and a confirmation redirect', async () => {
    const user = userEvent.setup()
    const beforeSignup = vi.fn()
    const onSignedIn = vi.fn()
    render(<AuthForm beforeSignup={beforeSignup} onSignedIn={onSignedIn} />)

    await user.type(screen.getByLabelText('Full name'), 'Alex Owner')
    await user.type(screen.getByLabelText('Email'), 'alex@example.com')
    await user.type(screen.getByLabelText('Password'), 'secure-pass-123')
    await user.click(screen.getAllByRole('button', { name: 'Create account' }).at(-1)!)

    await waitFor(() => expect(auth.signUp).toHaveBeenCalledOnce())
    expect(auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'alex@example.com',
        password: 'secure-pass-123',
        options: expect.objectContaining({
          data: { full_name: 'Alex Owner' },
          emailRedirectTo: expect.stringMatching(/\/welcome$/),
        }),
      }),
    )
    expect(beforeSignup).toHaveBeenCalledOnce()
    expect(onSignedIn).not.toHaveBeenCalled()
    expect(await screen.findByText(/We sent a confirmation link/)).toBeInTheDocument()
  })

  it('requires a valid email before contacting Supabase', async () => {
    render(<AuthForm onSignedIn={vi.fn()} />)
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Alex Owner' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'not-an-email' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secure-pass-123' } })
    fireEvent.click(screen.getAllByRole('button', { name: 'Create account' }).at(-1)!)

    expect(await screen.findByRole('alert')).toHaveTextContent('Enter your email address.')
    expect(auth.signUp).not.toHaveBeenCalled()
  })
})

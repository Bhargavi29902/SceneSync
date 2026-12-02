import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Check, LogOut, X } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'

type AuthDialogProps = {
  onClose: () => void
}

export default function AuthDialog({ onClose }: AuthDialogProps) {
  const { user, status, error: sessionError, signOut } = useAuth()
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const dialogRef = useRef<HTMLElement | null>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null
    const dialog = dialogRef.current
    dialog?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeRef.current()
        return
      }
      if (event.key !== 'Tab' || !dialog) return
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
      ))
      if (!focusable.length) {
        event.preventDefault()
        dialog.focus()
      } else if (event.shiftKey && document.activeElement === focusable[0]) {
        event.preventDefault()
        focusable[focusable.length - 1].focus()
      } else if (!event.shiftKey && document.activeElement === focusable[focusable.length - 1]) {
        event.preventDefault()
        focusable[0].focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      previousFocus?.focus()
    }
  }, [])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) return

    setBusy(true)
    setFormError('')
    setNotice('')
    try {
      if (mode === 'sign-up') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: displayName.trim() } },
        })
        if (error) {
          setFormError(error.message)
        } else if (data.session) {
          setNotice('Your SceneSync account is ready.')
        } else {
          setNotice('Account created. Check your email to confirm your address, then sign in.')
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (error) setFormError(error.message)
        else setNotice('You’re signed in.')
      }
    } catch (requestError: unknown) {
      setFormError(requestError instanceof Error ? requestError.message : 'Authentication request failed.')
    } finally {
      setBusy(false)
    }
  }

  const handleSignOut = async () => {
    setFormError('')
    const signOutError = await signOut()
    if (signOutError) setFormError(signOutError)
    else setNotice('You’re signed out.')
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section
        ref={dialogRef}
        className="quiz-modal auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        tabIndex={-1}
      >
        <div className="quiz-top">
          <span className="eyebrow-mini">YOUR SCENESYNC ACCOUNT</span>
          <button type="button" className="icon-button" aria-label="Close account dialog" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <h2 id="auth-title">{user ? 'You’re in.' : 'Make it personal.'}</h2>

        {status === 'loading' ? (
          <p className="auth-message" role="status">Checking your secure session…</p>
        ) : !supabase ? (
          <div className="auth-message">
            <p>Accounts are not configured for this deployment yet.</p>
            <p>Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to the environment, then redeploy.</p>
          </div>
        ) : user ? (
          <div className="auth-account">
            <p>Signed in as <b>{user.email}</b></p>
            {(formError || sessionError) && <p className="auth-error" role="alert">{formError || sessionError}</p>}
            {notice && <p className="auth-notice" role="status">{notice}</p>}
            <button type="button" className="secondary-button" onClick={handleSignOut}>
              <LogOut size={15} /> Sign out
            </button>
          </div>
        ) : (
          <>
            <div className="auth-tabs" aria-label="Account action">
              <button type="button" aria-pressed={mode === 'sign-in'} onClick={() => {
                setMode('sign-in')
                setFormError('')
                setNotice('')
              }}>Sign in</button>
              <button type="button" aria-pressed={mode === 'sign-up'} onClick={() => {
                setMode('sign-up')
                setFormError('')
                setNotice('')
              }}>Create account</button>
            </div>
            <form className="auth-form" onSubmit={submit}>
              {mode === 'sign-up' && (
                <label>
                  Display name
                  <input
                    autoComplete="name"
                    maxLength={64}
                    minLength={2}
                    onChange={(event) => setDisplayName(event.target.value)}
                    required
                    value={displayName}
                  />
                </label>
              )}
              <label>
                Email
                <input
                  autoComplete="email"
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  type="email"
                  value={email}
                />
              </label>
              <label>
                Password
                <input
                  autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
                  minLength={6}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  type="password"
                  value={password}
                />
              </label>
              {formError && <p className="auth-error" role="alert">{formError}</p>}
              {sessionError && <p className="auth-error" role="alert">{sessionError}</p>}
              {notice && <p className="auth-notice" role="status"><Check size={14} /> {notice}</p>}
              <button type="submit" className="primary-button" disabled={busy}>
                {busy ? 'Please wait…' : mode === 'sign-in' ? 'Sign in' : 'Create account'}
              </button>
            </form>
            <p className="auth-footnote">Your password is sent only to Supabase Auth over HTTPS.</p>
          </>
        )}
      </section>
    </div>
  )
}

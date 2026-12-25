import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { apiPost } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useI18n } from '../lib/i18n'
import { useToast } from '../lib/toast'
import { AuthShell } from '../components/AuthShell'
import { TurnstileWidget } from '../components/Turnstile'

// Compatibility note: lucide-react exports Eye & EyeOff (aliased below cleanly)
export function LoginPage() {
  const { login, verifyMfa, authMethods, isAuthenticated } = useAuth()
  const { tr } = useI18n()
  const toast = useToast()
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null)
  const [mfaToken, setMfaToken] = useState<string | null>(null)
  const [mfaCode, setMfaCode] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleTurnstile = useCallback((t: string | null) => setTurnstileToken(t), [])

  useEffect(() => {
    if (isAuthenticated) {
      navigate(params.get('next') || '/overview', { replace: true })
    }
  }, [isAuthenticated, navigate, params])

  const submitLogin = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const res = await login(email.trim(), password, turnstileToken)
      if (res.mfa_required && res.mfa_token) {
        setMfaToken(res.mfa_token)
        return
      }
      toast.ok(tr('Berhasil masuk', 'Signed in'))
      navigate(params.get('next') || '/overview', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : tr('Gagal masuk', 'Sign in failed'))
    } finally {
      setSubmitting(false)
    }
  }

  const submitMfa = async (e: FormEvent) => {
    e.preventDefault()
    if (!mfaToken) return
    setError(null)
    setSubmitting(true)
    try {
      await verifyMfa(mfaToken, mfaCode.trim())
      toast.ok(tr('Verifikasi 2FA berhasil', '2FA verified'))
      navigate('/overview', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : tr('Kode verifikasi tidak valid', 'Invalid verification code'))
    } finally {
      setSubmitting(false)
    }
  }

  if (mfaToken) {
    return (
      <AuthShell
        title={tr('Verifikasi Dua Langkah', 'Two-Factor Verification')}
        subtitle={tr('Masukkan kode 6 digit dari aplikasi authenticator Anda.', 'Enter the 6-digit code from your authenticator app.')}
      >
        <form onSubmit={submitMfa} className="stack-md">
          {error && <div className="alert alert-err">{error}</div>}
          <div className="field">
            <label className="field-label" htmlFor="mfa-code">
              {tr('Kode Authenticator / Recovery', 'Authenticator / Recovery Code')}
            </label>
            <input
              id="mfa-code"
              className="input input-mono"
              value={mfaCode}
              onChange={(e) => setMfaCode(e.target.value)}
              placeholder="123456"
              required
              autoFocus
            />
          </div>
          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting ? tr('Memverifikasi...', 'Verifying...') : tr('Verifikasi', 'Verify')}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMfaToken(null)}>
            {tr('← Kembali ke login', '← Back to sign in')}
          </button>
        </form>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title={tr('Masuk ke SpaceHost', 'Sign in to SpaceHost')}
      subtitle={tr('Kelola API key, kredit, dan penggunaan model AI Anda.', 'Manage your API keys, credits, and AI model usage.')}
      footer={
        <>
          {tr('Belum punya akun?', "Don't have an account?")}{' '}
          <Link to="/register" className="text-link">
            {tr('Daftar gratis', 'Create account')}
          </Link>
        </>
      }
    >
      <form onSubmit={submitLogin} className="stack-md">
        {params.get('error') && (
          <div className="alert alert-err">
            {tr('Autentikasi gagal:', 'Authentication error:')} {params.get('error')}
          </div>
        )}
        {error && <div className="alert alert-err">{error}</div>}

        <div className="field">
          <label className="field-label" htmlFor="login-email">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="dev@perusahaan.co.id"
            autoComplete="email"
            required
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="login-password">
            <span>{tr('Kata Sandi', 'Password')}</span>
            <Link to="/forgot-password" className="text-link" style={{ fontSize: 'var(--fs-2xs)' }}>
              {tr('Lupa sandi?', 'Forgot?')}
            </Link>
          </label>
          <div className="input-wrap">
            <input
              id="login-password"
              type={showPw ? 'text' : 'password'}
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className="input-adorn"
              onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? 'Sembunyikan sandi' : 'Lihat sandi'}
            >
              {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </div>

        {authMethods?.turnstile_site_key && (
          <TurnstileWidget siteKey={authMethods.turnstile_site_key} onToken={handleTurnstile} />
        )}

        <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
          {submitting ? tr('Memproses...', 'Signing in...') : tr('Masuk', 'Sign In')}
        </button>

        {authMethods?.google && (
          <>
            <div className="divider-label">{tr('atau', 'or')}</div>
            <button
              type="button"
              className="btn btn-secondary btn-full"
              onClick={() => {
                window.location.href = '/api/auth/google/start'
              }}
            >
              {tr('Lanjutkan dengan Google', 'Continue with Google')}
            </button>
          </>
        )}
      </form>
    </AuthShell>
  )
}

export function RegisterPage() {
  const { register, authMethods, isAuthenticated } = useAuth()
  const { tr } = useI18n()
  const toast = useToast()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [doneMessage, setDoneMessage] = useState<string | null>(null)

  const handleTurnstile = useCallback((t: string | null) => setTurnstileToken(t), [])

  useEffect(() => {
    if (isAuthenticated) navigate('/overview', { replace: true })
  }, [isAuthenticated, navigate])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const res = await register(name.trim(), email.trim(), password, turnstileToken)
      if (res.token) {
        toast.ok(tr('Akun berhasil dibuat', 'Account created'))
        navigate('/overview', { replace: true })
      } else {
        setDoneMessage(
          tr(
            'Akun dibuat! Periksa inbox email Anda untuk tautan verifikasi.',
            'Account created! Check your email inbox for the verification link.',
          ),
        )
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : tr('Gagal mendaftar', 'Registration failed'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      title={tr('Buat Akun SpaceHost', 'Create SpaceHost Account')}
      subtitle={tr('Satu API key untuk 50+ model AI kompatibel OpenAI.', 'One API key for 50+ OpenAI-compatible AI models.')}
      footer={
        <>
          {tr('Sudah punya akun?', 'Already have an account?')}{' '}
          <Link to="/login" className="text-link">
            {tr('Masuk', 'Sign in')}
          </Link>
        </>
      }
    >
      {authMethods && !authMethods.registration ? (
        <div className="alert alert-warn">
          {tr('Pendaftaran akun baru sedang ditutup sementara.', 'New registrations are currently closed.')}
        </div>
      ) : doneMessage ? (
        <div className="stack-md">
          <div className="alert alert-ok">{doneMessage}</div>
          <Link to="/login" className="btn btn-primary btn-full">
            {tr('Ke Halaman Masuk', 'Go to Sign In')}
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="stack-md">
          {error && <div className="alert alert-err">{error}</div>}
          <div className="field">
            <label className="field-label" htmlFor="reg-name">
              {tr('Nama Lengkap', 'Full Name')}
            </label>
            <input
              id="reg-name"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Budi Santoso"
              required
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="reg-email">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="dev@perusahaan.co.id"
              required
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="reg-pw">
              {tr('Kata Sandi', 'Password')}
            </label>
            <div className="input-wrap">
              <input
                id="reg-pw"
                type={showPw ? 'text' : 'password'}
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 8 karakter"
                minLength={8}
                required
              />
              <button
                type="button"
                className="input-adorn"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? 'Sembunyikan sandi' : 'Lihat sandi'}
              >
                {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {authMethods?.turnstile_site_key && (
            <TurnstileWidget siteKey={authMethods.turnstile_site_key} onToken={handleTurnstile} />
          )}

          <button type="submit" className="btn btn-brand btn-full" disabled={submitting}>
            {submitting ? tr('Mendaftarkan...', 'Creating account...') : tr('Daftar Sekarang', 'Create Account')}
          </button>
        </form>
      )}
    </AuthShell>
  )
}

export function ForgotPasswordPage() {
  const { tr } = useI18n()
  const [email, setEmail] = useState('')
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await apiPost('/auth/forgot-password', { email: email.trim() })
      setDone(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : tr('Gagal mengirim email reset', 'Failed to send reset email'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title={tr('Reset Kata Sandi', 'Reset Password')}
      subtitle={tr('Kami akan mengirim tautan reset ke email terdaftar Anda.', 'We will send a reset link to your registered email.')}
      footer={
        <Link to="/login" className="text-link">
          {tr('← Kembali ke halaman masuk', '← Back to sign in')}
        </Link>
      }
    >
      {done ? (
        <div className="alert alert-ok">
          {tr(
            'Jika email terdaftar, tautan reset kata sandi telah dikirim. Periksa inbox atau folder spam Anda.',
            'If that email is registered, a password reset link has been sent.',
          )}
        </div>
      ) : (
        <form onSubmit={submit} className="stack-md">
          {error && <div className="alert alert-err">{error}</div>}
          <div className="field">
            <label className="field-label" htmlFor="fp-email">
              Email
            </label>
            <input
              id="fp-email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="dev@perusahaan.co.id"
              required
            />
          </div>
          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? tr('Mengirim...', 'Sending...') : tr('Kirim Tautan Reset', 'Send Reset Link')}
          </button>
        </form>
      )}
    </AuthShell>
  )
}

export function ResetPasswordPage() {
  const { tr } = useI18n()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const token = params.get('token') || ''
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await apiPost('/auth/reset-password', { token, password })
      toast.ok(tr('Kata sandi berhasil diperbarui', 'Password updated'))
      navigate('/login')
    } catch (err) {
      setError(err instanceof Error ? err.message : tr('Gagal mereset sandi', 'Failed to reset password'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title={tr('Atur Sandi Baru', 'Set New Password')}>
      {!token ? (
        <div className="alert alert-err">{tr('Token reset tidak ditemukan di URL.', 'Reset token missing from URL.')}</div>
      ) : (
        <form onSubmit={submit} className="stack-md">
          {error && <div className="alert alert-err">{error}</div>}
          <div className="field">
            <label className="field-label" htmlFor="rp-pw">
              {tr('Kata Sandi Baru', 'New Password')}
            </label>
            <input
              id="rp-pw"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? tr('Menyimpan...', 'Saving...') : tr('Simpan Kata Sandi', 'Save Password')}
          </button>
        </form>
      )}
    </AuthShell>
  )
}

export function VerifyEmailPage() {
  const { tr } = useI18n()
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'err'>(token ? 'loading' : 'err')
  const [msg, setMsg] = useState(token ? '' : tr('Token verifikasi tidak ditemukan.', 'Verification token missing.'))

  useEffect(() => {
    if (!token) return
    apiPost('/auth/verify-email', { token })
      .then(() => {
        setStatus('ok')
        setMsg(tr('Email berhasil diverifikasi. Anda dapat masuk sekarang.', 'Email verified successfully.'))
      })
      .catch((err) => {
        setStatus('err')
        setMsg(err instanceof Error ? err.message : tr('Verifikasi gagal.', 'Verification failed.'))
      })
  }, [token, tr])

  return (
    <AuthShell title={tr('Verifikasi Email', 'Email Verification')}>
      <div className="stack-md">
        <div className={`alert ${status === 'ok' ? 'alert-ok' : status === 'err' ? 'alert-err' : 'alert-brand'}`}>
          {status === 'loading' ? tr('Memverifikasi token email...', 'Verifying email token...') : msg}
        </div>
        <Link to="/login" className="btn btn-primary btn-full">
          {tr('Lanjut ke Login', 'Continue to Sign In')}
        </Link>
      </div>
    </AuthShell>
  )
}

export function AcceptInvitePage() {
  const { tr } = useI18n()
  const { acceptToken } = useAuth()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get('token') || ''
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const res = await apiPost<{ token?: string }>('/auth/accept-invite', { token, name, password })
      if (res.token) await acceptToken(res.token)
      navigate('/overview', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : tr('Gagal menerima undangan', 'Failed to accept invite'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title={tr('Terima Undangan', 'Accept Invitation')}>
      <form onSubmit={submit} className="stack-md">
        {error && <div className="alert alert-err">{error}</div>}
        <div className="field">
          <label className="field-label" htmlFor="inv-name">
            {tr('Nama', 'Name')}
          </label>
          <input id="inv-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="inv-pw">
            {tr('Kata Sandi', 'Password')}
          </label>
          <input
            id="inv-pw"
            type="password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />
        </div>
        <button type="submit" className="btn btn-primary btn-full" disabled={loading || !token}>
          {loading ? tr('Memproses...', 'Joining...') : tr('Aktifkan Akun', 'Activate Account')}
        </button>
      </form>
    </AuthShell>
  )
}

export function AuthCallbackPage() {
  const { acceptToken } = useAuth()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { tr } = useI18n()

  useEffect(() => {
    const t = params.get('token')
    if (t) {
      acceptToken(t).finally(() => navigate('/overview', { replace: true }))
    } else {
      navigate('/login?error=missing_token', { replace: true })
    }
  }, [acceptToken, navigate, params])

  return (
    <AuthShell title={tr('Menghubungkan akun...', 'Signing you in...')}>
      <div className="alert alert-brand">{tr('Mohon tunggu sebentar.', 'Please wait a moment.')}</div>
    </AuthShell>
  )
}

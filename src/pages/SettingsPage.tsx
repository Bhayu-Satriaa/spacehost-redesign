import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { Shield } from 'lucide-react'
import { apiPost, apiPut } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useI18n } from '../lib/i18n'
import { useTheme } from '../lib/theme'
import { useToast } from '../lib/toast'
import { EmptyState } from '../components/EmptyState'

export function SettingsPage() {
  const { user, isAuthenticated, refreshUser } = useAuth()
  const { mode, setMode } = useTheme()
  const { lang, setLang, tr } = useI18n()
  const toast = useToast()

  const [name, setName] = useState(user?.name || '')
  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [mfaSecret, setMfaSecret] = useState<string | null>(null)
  const [mfaCode, setMfaCode] = useState('')

  useEffect(() => {
    setName(user?.name || '')
  }, [user?.name])

  const saveProfile = useMutation({
    mutationFn: () => apiPut('/me/profile', { name: name.trim() }),
    onSuccess: () => {
      toast.ok(tr('Profil diperbarui', 'Profile updated'))
      void refreshUser()
    },
    onError: (e) => toast.err(tr('Gagal menyimpan profil', 'Update failed'), e instanceof Error ? e.message : ''),
  })

  const savePassword = useMutation({
    mutationFn: () => apiPost('/me/password', { current_password: currentPw, new_password: newPw }),
    onSuccess: () => {
      setCurrentPw('')
      setNewPw('')
      toast.ok(tr('Kata sandi diubah', 'Password changed'))
    },
    onError: (e) => toast.err(tr('Gagal mengganti sandi', 'Password change failed'), e instanceof Error ? e.message : ''),
  })

  const setupMfa = useMutation({
    mutationFn: () => apiPost<{ secret?: string; otpauth_url?: string }>('/me/mfa/setup', {}),
    onSuccess: (res) => {
      setMfaSecret(res.secret || res.otpauth_url || 'OK')
    },
    onError: (e) => toast.err(tr('Gagal menyiapkan 2FA', 'MFA setup failed'), e instanceof Error ? e.message : ''),
  })

  const enableMfa = useMutation({
    mutationFn: () => apiPost('/me/mfa/enable', { code: mfaCode.trim() }),
    onSuccess: () => {
      setMfaSecret(null)
      setMfaCode('')
      toast.ok(tr('2FA berhasil diaktifkan', '2FA enabled'))
      void refreshUser()
    },
    onError: (e) => toast.err(tr('Kode 2FA tidak valid', 'Invalid 2FA code'), e instanceof Error ? e.message : ''),
  })

  return (
    <div className="stack-lg">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-eyebrow">ACCOUNT // SETTINGS</div>
          <h1 className="page-title">{tr('Pengaturan', 'Settings')}</h1>
          <p className="page-desc">
            {tr(
              'Atur profil akun, keamanan kata sandi, 2FA, tema antarmuka, dan bahasa.',
              'Manage profile details, password security, 2FA, interface theme, and language.',
            )}
          </p>
        </div>
      </div>

      {/* Appearance & Language (works even logged out) */}
      <section className="editorial-block editorial-block--tight">
        <div>
          <h2 className="editorial-label">{tr('Tampilan & Bahasa', 'Appearance & Language')}</h2>
          <p className="editorial-sub">{tr('Tersimpan lokal di browser Anda.', 'Stored locally in your browser.')}</p>
        </div>
        <div className="stack-md" style={{ maxWidth: '30rem' }}>
          <div className="field">
            <label className="field-label">{tr('Tema', 'Theme')}</label>
            <div className="chip-row">
              {(['light', 'dark', 'system'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`chip ${mode === m ? 'active' : ''}`}
                  onClick={() => setMode(m)}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <label className="field-label">{tr('Bahasa', 'Language')}</label>
            <div className="chip-row">
              <button type="button" className={`chip ${lang === 'id' ? 'active' : ''}`} onClick={() => setLang('id')}>
                Bahasa Indonesia
              </button>
              <button type="button" className={`chip ${lang === 'en' ? 'active' : ''}`} onClick={() => setLang('en')}>
                English
              </button>
            </div>
          </div>
        </div>
      </section>

      {!isAuthenticated ? (
        <EmptyState
          icon={<Shield size={24} />}
          title={tr('Login untuk pengaturan akun', 'Sign in for account settings')}
          description={tr('Ubah profil, kata sandi, dan 2FA setelah masuk ke akun Anda.', 'Edit profile, password, and 2FA after signing in.')}
          action={
            <Link to="/login?next=/settings" className="btn btn-brand">
              {tr('Masuk', 'Sign In')}
            </Link>
          }
        />
      ) : (
        <>
          <section className="editorial-block editorial-block--tight">
            <div>
              <h2 className="editorial-label">{tr('Profil', 'Profile')}</h2>
              <p className="editorial-sub">{user?.email}</p>
            </div>
            <form
              className="stack-md"
              style={{ maxWidth: '30rem' }}
              onSubmit={(e: FormEvent) => {
                e.preventDefault()
                saveProfile.mutate()
              }}
            >
              <div className="field">
                <label className="field-label" htmlFor="set-name">
                  {tr('Nama', 'Name')}
                </label>
                <input id="set-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <button type="submit" className="btn btn-primary" disabled={saveProfile.isPending}>
                  {tr('Simpan Profil', 'Save Profile')}
                </button>
              </div>
            </form>
          </section>

          <section className="editorial-block editorial-block--tight">
            <div>
              <h2 className="editorial-label">{tr('Kata Sandi', 'Password')}</h2>
              <p className="editorial-sub">{tr('Gunakan minimal 8 karakter yang unik.', 'Use at least 8 unique characters.')}</p>
            </div>
            <form
              className="stack-md"
              style={{ maxWidth: '30rem' }}
              onSubmit={(e: FormEvent) => {
                e.preventDefault()
                savePassword.mutate()
              }}
            >
              <div className="field">
                <label className="field-label" htmlFor="pw-cur">
                  {tr('Sandi Saat Ini', 'Current Password')}
                </label>
                <input
                  id="pw-cur"
                  type="password"
                  className="input"
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="pw-new">
                  {tr('Sandi Baru', 'New Password')}
                </label>
                <input
                  id="pw-new"
                  type="password"
                  className="input"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  minLength={8}
                  required
                />
              </div>
              <div>
                <button type="submit" className="btn btn-secondary" disabled={savePassword.isPending}>
                  {tr('Perbarui Sandi', 'Update Password')}
                </button>
              </div>
            </form>
          </section>

          <section className="editorial-block editorial-block--tight">
            <div>
              <h2 className="editorial-label">Two-Factor (2FA)</h2>
              <p className="editorial-sub">
                {user?.mfa_enabled ? tr('Status: Aktif', 'Status: Enabled') : tr('Status: Nonaktif', 'Status: Disabled')}
              </p>
            </div>
            <div className="stack-md" style={{ maxWidth: '30rem' }}>
              {user?.mfa_enabled ? (
                <div className="alert alert-ok">{tr('Akun Anda dilindungi oleh autentikasi 2FA.', 'Your account is protected with 2FA.')}</div>
              ) : mfaSecret ? (
                <div className="panel panel-body stack-md">
                  <div className="mono" style={{ fontSize: 'var(--fs-micro)', wordBreak: 'break-all' }}>
                    Secret: {mfaSecret}
                  </div>
                  <div className="row">
                    <input
                      className="input input-mono"
                      value={mfaCode}
                      onChange={(e) => setMfaCode(e.target.value)}
                      placeholder="123456"
                      style={{ maxWidth: '10rem' }}
                    />
                    <button
                      type="button"
                      className="btn btn-brand"
                      onClick={() => enableMfa.mutate()}
                      disabled={!mfaCode.trim() || enableMfa.isPending}
                    >
                      {tr('Aktifkan', 'Enable')}
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setupMfa.mutate()}
                    disabled={setupMfa.isPending}
                  >
                    {tr('Siapkan 2FA Authenticator', 'Setup 2FA Authenticator')}
                  </button>
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  )
}

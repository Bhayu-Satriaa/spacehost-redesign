import { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './lib/auth'
import { I18nProvider } from './lib/i18n'
import { ThemeProvider } from './lib/theme'
import { ToastProvider } from './lib/toast'
import { AppShell } from './components/AppShell'
import { LandingPage } from './pages/LandingPage'
import {
  AcceptInvitePage,
  AuthCallbackPage,
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
  VerifyEmailPage,
} from './pages/AuthPages'

const OverviewPage = lazy(() => import('./pages/OverviewPage').then((m) => ({ default: m.OverviewPage })))
const QuickStartPage = lazy(() => import('./pages/QuickStartPage').then((m) => ({ default: m.QuickStartPage })))
const PlaygroundPage = lazy(() => import('./pages/PlaygroundPage').then((m) => ({ default: m.PlaygroundPage })))
const ModelsPage = lazy(() => import('./pages/ModelsPage').then((m) => ({ default: m.ModelsPage })))
const KeysPage = lazy(() => import('./pages/KeysPage').then((m) => ({ default: m.KeysPage })))
const IntegrationsPage = lazy(() => import('./pages/IntegrationsPage').then((m) => ({ default: m.IntegrationsPage })))
const DocsPage = lazy(() => import('./pages/DocsPage').then((m) => ({ default: m.DocsPage })))
const UsagePage = lazy(() => import('./pages/UsagePage').then((m) => ({ default: m.UsagePage })))
const BillingPage = lazy(() => import('./pages/BillingPage').then((m) => ({ default: m.BillingPage })))
const PackagesPage = lazy(() => import('./pages/PackagesPage').then((m) => ({ default: m.PackagesPage })))
const FreeTokensPage = lazy(() => import('./pages/FreeTokensPage').then((m) => ({ default: m.FreeTokensPage })))
const AffiliatePage = lazy(() => import('./pages/AffiliatePage').then((m) => ({ default: m.AffiliatePage })))
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })))
const SupportPage = lazy(() => import('./pages/SupportPage').then((m) => ({ default: m.SupportPage })))
const SupportTicketDetailPage = lazy(() =>
  import('./pages/SupportPage').then((m) => ({ default: m.SupportTicketDetailPage })),
)

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

function PageFallback() {
  return (
    <div className="mono muted" style={{ padding: '2rem 0', fontSize: 'var(--fs-micro)' }}>
      Loading module...
    </div>
  )
}

function ShellRoute({ children, flush = false, publicMode = false }: { children: React.ReactNode; flush?: boolean; publicMode?: boolean }) {
  return (
    <AppShell flush={flush} publicMode={publicMode}>
      <Suspense fallback={<PageFallback />}>{children}</Suspense>
    </AppShell>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <I18nProvider>
          <ToastProvider>
            <AuthProvider>
              <BrowserRouter>
                <Routes>
                  {/* Flagship opencode-inspired landing */}
                  <Route
                    path="/"
                    element={
                      <ShellRoute flush publicMode>
                        <LandingPage />
                      </ShellRoute>
                    }
                  />

                  {/* Auth suite */}
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route path="/verify-email" element={<VerifyEmailPage />} />
                  <Route path="/accept-invite" element={<AcceptInvitePage />} />
                  <Route path="/auth/callback" element={<AuthCallbackPage />} />

                  {/* Developer Console routes */}
                  <Route path="/overview" element={<ShellRoute><OverviewPage /></ShellRoute>} />
                  <Route path="/dashboard" element={<Navigate to="/overview" replace />} />
                  <Route path="/quickstart" element={<ShellRoute><QuickStartPage /></ShellRoute>} />
                  <Route path="/playground" element={<ShellRoute><PlaygroundPage /></ShellRoute>} />
                  <Route path="/models" element={<ShellRoute><ModelsPage /></ShellRoute>} />
                  <Route path="/keys" element={<ShellRoute><KeysPage /></ShellRoute>} />
                  <Route path="/integrations" element={<ShellRoute><IntegrationsPage /></ShellRoute>} />
                  <Route path="/docs" element={<ShellRoute><DocsPage /></ShellRoute>} />
                  <Route path="/usage" element={<ShellRoute><UsagePage /></ShellRoute>} />
                  <Route path="/activity" element={<Navigate to="/usage" replace />} />
                  <Route path="/billing" element={<ShellRoute><BillingPage /></ShellRoute>} />
                  <Route path="/credits" element={<Navigate to="/billing" replace />} />
                  <Route path="/packages" element={<ShellRoute><PackagesPage /></ShellRoute>} />
                  <Route path="/free-tokens" element={<ShellRoute><FreeTokensPage /></ShellRoute>} />
                  <Route path="/affiliate" element={<ShellRoute><AffiliatePage /></ShellRoute>} />
                  <Route path="/settings" element={<ShellRoute><SettingsPage /></ShellRoute>} />
                  <Route path="/support" element={<ShellRoute><SupportPage /></ShellRoute>} />
                  <Route path="/support/tickets/:id" element={<ShellRoute><SupportTicketDetailPage /></ShellRoute>} />

                  {/* Fallback */}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </BrowserRouter>
            </AuthProvider>
          </ToastProvider>
        </I18nProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}

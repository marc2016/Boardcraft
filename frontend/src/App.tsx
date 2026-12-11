import { Route, Routes } from 'react-router'

import { AppearanceProvider } from '@/appearance/AppearanceProvider'
import AuthLayout from '@/auth/AuthLayout'
import { AuthProvider } from '@/auth/AuthProvider'
import { AnonymousOnly, RequireAccount } from '@/auth/guards'
import AdminPage from '@/pages/AdminPage'
import NotFoundPage from '@/pages/NotFoundPage'
import SettingsPage from '@/pages/SettingsPage'
import StartPage from '@/pages/StartPage'
import ConfirmEmailPage from '@/pages/auth/ConfirmEmailPage'
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage'
import PasskeySetupPage from '@/pages/auth/PasskeySetupPage'
import RegisterPage from '@/pages/auth/RegisterPage'
import ResetPasswordPage from '@/pages/auth/ResetPasswordPage'
import SignInPage from '@/pages/auth/SignInPage'
import AppShell from '@/shell/AppShell'

export default function App() {
  return (
    <AppearanceProvider>
      <AuthProvider>
        <Routes>
          {/* Before signing in: without the shell. */}
          <Route element={<AuthLayout />}>
            <Route element={<AnonymousOnly />}>
              <Route path="/sign-in" element={<SignInPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/confirm-email" element={<ConfirmEmailPage />} />
            <Route element={<RequireAccount />}>
              <Route path="/passkey-setup" element={<PasskeySetupPage />} />
            </Route>
          </Route>
          {/* Everything else: for signed-in people, inside the shell. */}
          <Route element={<RequireAccount />}>
            <Route element={<AppShell />}>
              <Route path="/" element={<StartPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </AppearanceProvider>
  )
}

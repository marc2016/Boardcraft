import { Route, Routes } from 'react-router'

import { AppearanceProvider } from '@/appearance/AppearanceProvider'
import { LanguageProvider } from '@/i18n/LanguageProvider'
import AuthLayout from '@/auth/AuthLayout'
import { AuthProvider } from '@/auth/AuthProvider'
import { AnonymousOnly, RequireAccount } from '@/auth/guards'
import { BoardsProvider } from '@/boards/BoardsProvider'
import { UpdateNotice } from '@/components/UpdateNotice'
import AdminAccountPage from '@/pages/AdminAccountPage'
import AdminPage from '@/pages/AdminPage'
import BoardPage from '@/pages/BoardPage'
import ConnectPage from '@/pages/ConnectPage'
import GuestBoardPage from '@/pages/GuestBoardPage'
import GuestInboxPage from '@/pages/GuestInboxPage'
import JoinPage from '@/pages/JoinPage'
import NotFoundPage from '@/pages/NotFoundPage'
import SettingsPage from '@/pages/SettingsPage'
import ConfirmEmailPage from '@/pages/auth/ConfirmEmailPage'
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage'
import PasskeySetupPage from '@/pages/auth/PasskeySetupPage'
import RegisterPage from '@/pages/auth/RegisterPage'
import ResetPasswordPage from '@/pages/auth/ResetPasswordPage'
import SignInPage from '@/pages/auth/SignInPage'
import OverviewPage from '@/pages/boards/OverviewPage'
import TrashPage from '@/pages/boards/TrashPage'
import TemplatesPage from '@/pages/templates/TemplatesPage'
import AppShell from '@/shell/AppShell'

export default function App() {
  return (
    <LanguageProvider>
      <AppearanceProvider>
        {/* On every page, boards and the pages before sign-in included. */}
        <UpdateNotice />
        <AuthProvider>
          <Routes>
            {/* The page behind the QR code of a note inbox: for anybody, with or without an account. */}
            <Route path="/g/:token" element={<GuestInboxPage />} />
            {/* The page of a guest link: the whole board, for anybody, with or without an account. */}
            <Route path="/guest/:token" element={<GuestBoardPage />} />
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
              {/* A board fills the window; it brings the shell itself when it has nothing to show. */}
              <Route path="/b/:boardId" element={<BoardPage />} />
              <Route element={<AppShell />}>
                {/* The views of the overview share one answer of the server. */}
                <Route element={<BoardsProvider />}>
                  <Route
                    path="/"
                    element={<OverviewPage key="all" view="all" />}
                  />
                  <Route
                    path="/folders/:folderId"
                    element={<OverviewPage key="folder" view="folder" />}
                  />
                  <Route
                    path="/recent"
                    element={<OverviewPage key="recent" view="recent" />}
                  />
                  <Route
                    path="/shared"
                    element={<OverviewPage key="shared" view="shared" />}
                  />
                </Route>
                <Route path="/trash" element={<TrashPage />} />
                <Route path="/templates" element={<TemplatesPage />} />
                <Route path="/join/:token" element={<JoinPage />} />
                <Route path="/connect/:requestId" element={<ConnectPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="/admin/:section" element={<AdminPage />} />
                <Route
                  path="/admin/accounts/:accountId"
                  element={<AdminAccountPage />}
                />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Route>
          </Routes>
        </AuthProvider>
      </AppearanceProvider>
    </LanguageProvider>
  )
}

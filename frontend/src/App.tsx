import { Route, Routes } from 'react-router'

import { AppearanceProvider } from '@/appearance/AppearanceProvider'
import NotFoundPage from '@/pages/NotFoundPage'
import SettingsPage from '@/pages/SettingsPage'
import StartPage from '@/pages/StartPage'
import AppShell from '@/shell/AppShell'

export default function App() {
  return (
    <AppearanceProvider>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<StartPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AppearanceProvider>
  )
}

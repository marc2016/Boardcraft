import { useFocusedFieldInView } from '@/lib/useVisualViewport'
import { useAuth } from '@/auth/AuthContext'
import { useT } from '@/i18n/LanguageContext'

import { AboutSection } from './settings/AboutSection'
import { AppearanceSection } from './settings/AppearanceSection'
import { AssistantsSection } from './settings/AssistantsSection'
import { DeleteAccountSection } from './settings/DeleteAccountSection'
import { LanguageSection } from './settings/LanguageSection'
import { OidcSection } from './settings/OidcSection'
import { PasskeysSection } from './settings/PasskeysSection'
import { PasswordSection } from './settings/PasswordSection'
import { ProfileSection } from './settings/ProfileSection'
import { ToolbarSection } from './settings/ToolbarSection'

export default function SettingsPage() {
  const { oidc } = useAuth()
  const t = useT()
  useFocusedFieldInView()

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-1 py-4 md:px-6 md:py-8">
      <h1 className="text-2xl font-semibold tracking-tight">
        {t.nav.settings}
      </h1>
      <ProfileSection />
      <PasswordSection />
      <PasskeysSection />
      {oidc && <OidcSection provider={oidc} />}
      <LanguageSection />
      <AppearanceSection />
      <ToolbarSection />
      <AssistantsSection />
      <AboutSection />
      <DeleteAccountSection />
    </div>
  )
}

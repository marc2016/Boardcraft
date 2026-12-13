import { ToolbarCustomizer } from '@/whiteboard/ToolbarCustomizer'
import { useT } from '@/i18n/LanguageContext'

import { SettingsSection } from './SettingsSection'

export function ToolbarSection() {
  const t = useT()
  return (
    <SettingsSection
      title={t.settings.toolbar.title}
      description={t.settings.toolbar.description}
    >
      <ToolbarCustomizer />
    </SettingsSection>
  )
}

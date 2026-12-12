import { ToolbarCustomizer } from '@/whiteboard/ToolbarCustomizer'

import { SettingsSection } from './SettingsSection'

export function ToolbarSection() {
  return (
    <SettingsSection
      title="Toolbar"
      description="Which tools the toolbar of a board shows, and in which order. The others stay in the menu “More tools” and keep their keys. Saved with your account."
    >
      <ToolbarCustomizer />
    </SettingsSection>
  )
}

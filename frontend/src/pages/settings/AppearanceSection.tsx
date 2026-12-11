import { useAppearance } from '@/appearance/AppearanceContext'
import { Switch } from '@/components/ui/switch'

import { SettingsSection } from './SettingsSection'

export function AppearanceSection() {
  const { glass, systemOverride, setGlass } = useAppearance()

  return (
    <SettingsSection
      title="Appearance"
      description="How Boardcraft looks in this browser."
    >
      <div className="flex items-start justify-between gap-6">
        <div className="grid gap-1">
          <label htmlFor="glass-look" className="text-sm font-medium">
            Glass look
          </label>
          <p
            id="glass-look-description"
            className="text-sm text-muted-foreground"
          >
            Surfaces are translucent and let the drafting board show through.
          </p>
          {systemOverride && (
            <p id="glass-look-override" className="text-sm">
              Your system asks for reduced transparency, so the glass look stays
              off.
            </p>
          )}
        </div>
        <Switch
          id="glass-look"
          checked={glass}
          disabled={systemOverride}
          onCheckedChange={setGlass}
          aria-describedby={
            systemOverride
              ? 'glass-look-description glass-look-override'
              : 'glass-look-description'
          }
        />
      </div>
    </SettingsSection>
  )
}

import { useAppearance } from '@/appearance/AppearanceContext'
import type { SchemeChoice } from '@/appearance/appearance'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Switch } from '@/components/ui/switch'

import { SettingsSection } from './SettingsSection'

const SCHEMES: { value: SchemeChoice; name: string }[] = [
  { value: 'light', name: 'Light' },
  { value: 'dark', name: 'Dark' },
  { value: 'system', name: 'Match the system' },
]

export function AppearanceSection() {
  const { glass, systemOverride, setGlass, scheme, setScheme } = useAppearance()

  return (
    <SettingsSection
      title="Appearance"
      description="How Boardcraft looks in this browser."
    >
      <div className="mb-6 grid gap-2">
        <span id="colour-scheme-label" className="text-sm font-medium">
          Colour scheme
        </span>
        <RadioGroup
          aria-labelledby="colour-scheme-label"
          aria-describedby="colour-scheme-description"
          value={scheme}
          onValueChange={(value) => setScheme(value as SchemeChoice)}
          className="flex flex-wrap gap-2"
        >
          {SCHEMES.map(({ value, name }) => (
            <RadioGroupItem
              key={value}
              value={value}
              className="h-9 border border-border px-3 text-sm data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
            >
              {name}
            </RadioGroupItem>
          ))}
        </RadioGroup>
        <p
          id="colour-scheme-description"
          className="text-sm text-muted-foreground"
        >
          Boards stay light paper in both, so that what is drawn on them looks
          the same for everybody.
        </p>
      </div>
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

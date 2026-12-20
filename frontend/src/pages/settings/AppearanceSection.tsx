import { useAppearance } from '@/appearance/AppearanceContext'
import { GLASS_STRENGTH_STEP, type SchemeChoice } from '@/appearance/appearance'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { useT } from '@/i18n/LanguageContext'
import { formatPercent } from '@/lib/format'

import { SettingsSection } from './SettingsSection'

const SCHEMES: SchemeChoice[] = ['light', 'dark', 'system']

export function AppearanceSection() {
  const {
    glass,
    systemOverride,
    setGlass,
    glassStrength,
    setGlassStrength,
    scheme,
    setScheme,
  } = useAppearance()
  const t = useT()

  return (
    <SettingsSection
      title={t.settings.appearance.title}
      description={t.settings.appearance.description}
    >
      <div className="mb-6 grid gap-2">
        <span id="colour-scheme-label" className="text-sm font-medium">
          {t.settings.appearance.scheme}
        </span>
        <RadioGroup
          aria-labelledby="colour-scheme-label"
          aria-describedby="colour-scheme-description"
          value={scheme}
          onValueChange={(value) => setScheme(value as SchemeChoice)}
          className="flex flex-wrap gap-2"
        >
          {SCHEMES.map((value) => (
            <RadioGroupItem
              key={value}
              value={value}
              className="h-9 border border-border px-3 text-sm data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
            >
              {t.settings.appearance.schemes[value]}
            </RadioGroupItem>
          ))}
        </RadioGroup>
        <p
          id="colour-scheme-description"
          className="text-sm text-muted-foreground"
        >
          {t.settings.appearance.schemeHint}
        </p>
      </div>
      <div className="flex items-start justify-between gap-6">
        <div className="grid gap-1">
          <label htmlFor="glass-look" className="text-sm font-medium">
            {t.settings.appearance.glass}
          </label>
          <p
            id="glass-look-description"
            className="text-sm text-muted-foreground"
          >
            {t.settings.appearance.glassHint}
          </p>
          {systemOverride && (
            <p id="glass-look-override" className="text-sm">
              {t.settings.appearance.glassOverride}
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
      <div className="mt-4 grid gap-2">
        <div className="flex items-baseline justify-between gap-4">
          <span id="glass-strength-label" className="text-sm font-medium">
            {t.settings.appearance.glassStrength}
          </span>
          <span
            className="text-sm text-muted-foreground tabular-nums"
            aria-hidden="true"
          >
            {formatPercent(glassStrength)}
          </span>
        </div>
        <Slider
          aria-label={t.settings.appearance.glassStrength}
          aria-valuetext={formatPercent(glassStrength)}
          aria-describedby="glass-strength-description"
          min={0}
          max={100}
          step={GLASS_STRENGTH_STEP}
          value={[glassStrength]}
          disabled={!glass}
          onValueChange={([value]) => setGlassStrength(value)}
        />
        <p
          id="glass-strength-description"
          className="text-sm text-muted-foreground"
        >
          {t.settings.appearance.glassStrengthHint}
        </p>
      </div>
    </SettingsSection>
  )
}

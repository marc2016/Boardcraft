import { useAccount, useAuth } from '@/auth/AuthContext'
import { Alert } from '@/components/ui/alert'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { browserLanguage, isLanguage, LANGUAGES, type Language } from '@/i18n'
import { useLanguage } from '@/i18n/LanguageContext'
import { setAccountLanguage } from '@/lib/api'
import { useAction } from '@/lib/useAction'

import { SettingsSection } from './SettingsSection'

const BROWSER = 'browser'

/** The language of the app, kept with the account; or the browser's. */
export function LanguageSection() {
  const { t, setLanguage } = useLanguage()
  const { updateAccount } = useAuth()
  const account = useAccount()
  const { error, run } = useAction()
  const chosen = isLanguage(account.language) ? account.language : BROWSER

  function choose(value: string) {
    const language: Language | null = isLanguage(value) ? value : null
    // Shown at once; the account follows.
    void setLanguage(language ?? browserLanguage())
    void run(async () => {
      updateAccount(await setAccountLanguage(language))
    })
  }

  return (
    <SettingsSection
      title={t.settings.language.title}
      description={t.settings.language.description}
    >
      <div className="grid gap-3">
        {error && <Alert variant="destructive">{error}</Alert>}
        <RadioGroup
          aria-label={t.settings.language.title}
          value={chosen}
          onValueChange={choose}
          className="flex flex-wrap gap-2"
        >
          <RadioGroupItem
            value={BROWSER}
            className="h-9 border border-border px-3 text-sm data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
          >
            {t.settings.language.browser}
          </RadioGroupItem>
          {LANGUAGES.map(({ code, name }) => (
            <RadioGroupItem
              key={code}
              value={code}
              lang={code}
              className="h-9 border border-border px-3 text-sm data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
            >
              {name}
            </RadioGroupItem>
          ))}
        </RadioGroup>
      </div>
    </SettingsSection>
  )
}

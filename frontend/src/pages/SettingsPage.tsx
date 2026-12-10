import { useAppearance } from '@/appearance/AppearanceContext'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'

export default function SettingsPage() {
  const { glass, systemOverride, setGlass } = useAppearance()

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-1 py-4 md:px-6 md:py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <section aria-labelledby="appearance-heading">
        <Card>
          <CardHeader>
            <CardTitle>
              <h2 id="appearance-heading" className="text-lg">
                Appearance
              </h2>
            </CardTitle>
            <CardDescription>
              How Boardcraft looks in this browser.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-start justify-between gap-6">
              <div className="grid gap-1">
                <label htmlFor="glass-look" className="text-sm font-medium">
                  Glass look
                </label>
                <p
                  id="glass-look-description"
                  className="text-sm text-muted-foreground"
                >
                  Surfaces are translucent and let the drafting board show
                  through.
                </p>
                {systemOverride && (
                  <p id="glass-look-override" className="text-sm">
                    Your system asks for reduced transparency, so the glass look
                    stays off.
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
          </CardContent>
        </Card>
      </section>
    </div>
  )
}

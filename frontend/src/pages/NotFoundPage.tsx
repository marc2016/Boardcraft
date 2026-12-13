import { Link } from 'react-router'

import { Button } from '@/components/ui/button'
import { useT } from '@/i18n/LanguageContext'

export default function NotFoundPage() {
  const t = useT()
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 py-6 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">
        {t.notFound.title}
      </h1>
      <p className="text-sm text-muted-foreground">{t.notFound.text}</p>
      <Button asChild>
        <Link to="/">{t.notFound.back}</Link>
      </Button>
    </div>
  )
}

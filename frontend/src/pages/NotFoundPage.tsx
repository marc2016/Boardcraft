import { Link } from 'react-router'

import { Button } from '@/components/ui/button'

export default function NotFoundPage() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 bg-muted p-6 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
      <p className="text-sm text-muted-foreground">
        There is nothing at this address yet.
      </p>
      <Button asChild>
        <Link to="/">Back to Boardcraft</Link>
      </Button>
    </main>
  )
}

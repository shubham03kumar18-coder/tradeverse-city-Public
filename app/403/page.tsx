import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ShieldX } from 'lucide-react'

export const metadata = { title: '403 Access Denied — Tradeverse City' }

export default function ForbiddenPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center px-4">
      <div className="rounded-full bg-destructive/10 border border-destructive/20 p-5 mb-6">
        <ShieldX className="h-10 w-10 text-destructive" />
      </div>
      <h1 className="text-3xl font-bold">Access Denied</h1>
      <p className="mt-2 text-muted-foreground max-w-sm">
        You do not have permission to access this page. Admin access is required.
      </p>
      <div className="mt-8 flex gap-3">
        <Button asChild>
          <Link href="/dashboard">Go to Dashboard</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/">Home</Link>
        </Button>
      </div>
    </div>
  )
}

import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { NavActions } from './nav-actions'

export async function Navbar() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  let isAdmin = false
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('user_id', user.id)
      .single()
    isAdmin = profile?.is_admin ?? false
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-xl font-bold tracking-tight">
            <span className="text-primary">Tradeverse</span>
            <span className="text-foreground"> City</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <Link href="/catalog" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            Catalog
          </Link>
          <Link href="/contact" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            Contact
          </Link>
          {user && (
            <Link href="/dashboard/my-library" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              My Library
            </Link>
          )}
          {isAdmin && (
            <Link href="/admin" className="text-sm text-primary hover:text-primary/80 transition-colors font-medium">
              Admin
            </Link>
          )}
        </nav>

        <NavActions user={user} isAdmin={isAdmin} />
      </div>
    </header>
  )
}

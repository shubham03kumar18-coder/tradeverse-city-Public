import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/layout/navbar'
import { BookOpen, ShoppingBag, IndianRupee, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

export const metadata = {
  title: 'Dashboard — Tradeverse City',
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name')
    .eq('user_id', user.id)
    .single()

  let purchases: { ebook_id: string; amount: number; payment_status: string }[] = []
  if (profile) {
    const { data } = await supabase
      .from('purchases')
      .select('ebook_id, amount, payment_status')
      .eq('user_id', profile.id)
    purchases = data ?? []
  }

  const completed = purchases.filter(p => p.payment_status === 'completed')
  const totalSpent = completed.reduce((s, p) => s + Number(p.amount), 0)
  const firstName = profile?.full_name?.split(' ')[0] ?? 'Trader'

  const stats = [
    { label: 'Ebooks Purchased', value: completed.length, icon: BookOpen, color: 'text-primary' },
    { label: 'Total Invested', value: `₹${totalSpent.toFixed(0)}`, icon: IndianRupee, color: 'text-primary' },
    { label: 'Orders', value: purchases.length, icon: ShoppingBag, color: 'text-primary' },
  ]

  const quickLinks = [
    { label: 'Browse Catalog', href: '/catalog', desc: 'Discover new trading ebooks' },
    { label: 'My Library', href: '/dashboard/my-library', desc: 'Access your purchased ebooks' },
    { label: 'Order History', href: '/dashboard/order-history', desc: 'View past transactions' },
    { label: 'Profile Settings', href: '/dashboard/profile-settings', desc: 'Update your account details' },
  ]

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="mb-10">
          <h1 className="text-3xl font-bold">
            Welcome back, <span className="text-primary">{firstName}</span>
          </h1>
          <p className="mt-1 text-muted-foreground">Here&apos;s an overview of your trading education journey.</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 mb-10">
          {stats.map(stat => (
            <div key={stat.label} className="rounded-lg border border-border bg-card p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-md bg-primary/10 p-2">
                  <stat.icon className={`h-5 w-5 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                  <p className="text-xl font-bold">{stat.value}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Quick links */}
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4">Quick Links</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {quickLinks.map(link => (
            <Link
              key={link.href}
              href={link.href}
              className="flex items-center justify-between rounded-lg border border-border bg-card p-4 hover:border-primary/40 transition-colors group"
            >
              <div>
                <p className="font-medium text-sm">{link.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{link.desc}</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
            </Link>
          ))}
        </div>

        {completed.length === 0 && (
          <div className="mt-10 rounded-lg border border-dashed border-border p-10 text-center">
            <BookOpen className="mx-auto h-10 w-10 text-muted-foreground/30 mb-3" />
            <p className="font-medium">No ebooks yet</p>
            <p className="text-sm text-muted-foreground mt-1">Start your trading education journey today.</p>
            <Button className="mt-4" asChild>
              <Link href="/catalog">Browse Catalog</Link>
            </Button>
          </div>
        )}
      </main>
    </div>
  )
}

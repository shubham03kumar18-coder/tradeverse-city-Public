import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getAdminStats } from '@/app/actions/ebooks'
import { AdminSidebar } from '@/components/admin/admin-sidebar'
import { IndianRupee, BookOpen, Users, ShoppingBag, TrendingUp, MessageSquare } from 'lucide-react'

export const metadata = { title: 'Admin Dashboard — Tradeverse City' }

export default async function AdminDashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('user_id', user.id)
    .single()

  if (!profile?.is_admin) redirect('/403')

  const stats = await getAdminStats()

  const statCards = [
    { label: 'Total Revenue', value: `₹${stats.totalRevenue.toFixed(0)}`, icon: IndianRupee, sub: 'All time' },
    { label: 'Monthly Revenue', value: `₹${stats.monthRevenue.toFixed(0)}`, icon: TrendingUp, sub: 'This month' },
    { label: 'Weekly Revenue', value: `₹${stats.weekRevenue.toFixed(0)}`, icon: TrendingUp, sub: 'Last 7 days' },
    { label: 'Avg Order Value', value: `₹${stats.avgOrder.toFixed(0)}`, icon: IndianRupee, sub: 'Per completed order' },
    { label: 'Ebooks Sold', value: stats.totalSold, icon: BookOpen, sub: 'Completed' },
    { label: 'Total Users', value: stats.totalUsers, icon: Users, sub: 'Registered' },
    { label: 'Ebook Catalog', value: stats.totalEbooks, icon: BookOpen, sub: 'Total ebooks' },
    { label: 'New Inquiries', value: stats.newInquiries, icon: MessageSquare, sub: 'Unread' },
  ]

  return (
    <div className="flex min-h-screen bg-background">
      <AdminSidebar />
      <main className="flex-1 p-6 lg:p-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Platform overview and statistics</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statCards.map(card => (
            <div key={card.label} className="rounded-lg border border-border bg-card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">{card.label}</p>
                  <p className="text-2xl font-bold">{card.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{card.sub}</p>
                </div>
                <div className="rounded-md bg-primary/10 p-2">
                  <card.icon className="h-4 w-4 text-primary" />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { href: '/admin/ebooks', label: 'Manage Ebooks', desc: 'Upload, edit & organize your catalog' },
            { href: '/admin/orders', label: 'View Orders', desc: 'Track all customer purchases' },
            { href: '/admin/inquiries', label: 'Inquiries', desc: `${stats.newInquiries} new messages` },
          ].map(link => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg border border-border bg-card p-5 hover:border-primary/40 transition-colors group"
            >
              <p className="font-semibold text-sm group-hover:text-primary transition-colors">{link.label}</p>
              <p className="text-xs text-muted-foreground mt-1">{link.desc}</p>
            </Link>
          ))}
        </div>
      </main>
    </div>
  )
}

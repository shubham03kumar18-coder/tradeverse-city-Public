import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/layout/navbar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { BookOpen } from 'lucide-react'

export const metadata = { title: 'Order History — Tradeverse City' }

const statusColor: Record<string, string> = {
  completed: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  pending: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
  failed: 'bg-destructive/10 text-destructive border-destructive/20',
}

export default async function OrderHistoryPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login?next=/dashboard/order-history')

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()

  let orders: Array<{
    id: string
    order_id: string
    amount: number
    payment_status: string
    purchased_at: string
    ebooks: { title: string; slug: string } | null
  }> = []

  if (profile) {
    const { data } = await supabase
      .from('purchases')
      .select('id, order_id, amount, payment_status, purchased_at, ebooks(title, slug)')
      .eq('user_id', profile.id)
      .order('purchased_at', { ascending: false })
    orders = (data ?? []) as typeof orders
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Order <span className="text-primary">History</span></h1>
          <p className="mt-1 text-muted-foreground">{orders.length} order{orders.length !== 1 ? 's' : ''}</p>
        </div>

        {orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed border-border rounded-lg">
            <BookOpen className="h-12 w-12 text-muted-foreground/20 mb-4" />
            <p className="font-medium">No orders yet</p>
            <Button className="mt-4" asChild><Link href="/catalog">Browse Catalog</Link></Button>
          </div>
        ) : (
          <div className="rounded-lg border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead>Ebook</TableHead>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map(order => (
                  <TableRow key={order.id} className="border-border">
                    <TableCell className="font-medium max-w-[200px] truncate">
                      {order.ebooks?.title ?? 'Unknown'}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {order.order_id.slice(0, 20)}...
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(order.purchased_at).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric',
                      })}
                    </TableCell>
                    <TableCell className="font-semibold text-primary">
                      ₹{Number(order.amount).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium capitalize ${statusColor[order.payment_status] ?? ''}`}>
                        {order.payment_status}
                      </span>
                    </TableCell>
                    <TableCell>
                      {order.payment_status === 'completed' && order.ebooks?.slug && (
                        <Button size="sm" variant="ghost" className="h-7 text-xs" asChild>
                          <Link href={`/ebook/${order.ebooks.slug}/read`}>Read</Link>
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </main>
    </div>
  )
}

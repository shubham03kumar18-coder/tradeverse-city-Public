import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getAdminOrders } from '@/app/actions/ebooks'
import { AdminSidebar } from '@/components/admin/admin-sidebar'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'

export const metadata = { title: 'Orders — Admin' }

const statusColor: Record<string, string> = {
  completed: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  pending: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
  failed: 'bg-destructive/10 text-destructive border-destructive/20',
}

export default async function AdminOrdersPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('user_id', user.id)
    .single()

  if (!profile?.is_admin) redirect('/403')

  const { data: orders } = await getAdminOrders()

  const completed = (orders ?? []).filter(o => o.payment_status === 'completed')
  const totalRevenue = completed.reduce((s, o) => s + Number(o.amount), 0)
  const avgOrderValue = completed.length ? totalRevenue / completed.length : 0

  return (
    <div className="flex min-h-screen bg-background">
      <AdminSidebar />
      <main className="flex-1 p-6 lg:p-8 overflow-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">Orders</h1>
          <p className="text-sm text-muted-foreground">{orders?.length ?? 0} total orders</p>
        </div>

        {/* Revenue summary */}
        <div className="grid grid-cols-2 gap-4 mb-8 sm:grid-cols-4">
          {[
            { label: 'Total Revenue', value: `₹${totalRevenue.toFixed(0)}` },
            { label: 'Completed', value: completed.length },
            { label: 'Pending', value: (orders ?? []).filter(o => o.payment_status === 'pending').length },
            { label: 'Avg Order Value', value: `₹${avgOrderValue.toFixed(0)}` },
          ].map(s => (
            <div key={s.label} className="rounded-lg border border-border bg-card p-4">
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className="text-xl font-bold mt-0.5 text-primary">{s.value}</p>
            </div>
          ))}
        </div>

        <div className="rounded-lg border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead>User</TableHead>
                <TableHead>Ebook</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(orders ?? []).map(order => (
                <TableRow key={order.id} className="border-border">
                  <TableCell>
                    <div>
                      <p className="text-sm font-medium">{(order.profiles as any)?.full_name ?? 'Unknown'}</p>
                      <p className="text-xs text-muted-foreground">{(order.profiles as any)?.email}</p>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm max-w-[200px] truncate">
                    {(order.ebooks as any)?.title ?? 'Unknown'}
                  </TableCell>
                  <TableCell className="font-semibold text-primary">₹{Number(order.amount).toFixed(2)}</TableCell>
                  <TableCell>
                    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium capitalize ${statusColor[order.payment_status] ?? ''}`}>
                      {order.payment_status}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(order.purchased_at).toLocaleDateString('en-IN', {
                      day: 'numeric', month: 'short', year: 'numeric',
                    })}
                  </TableCell>
                </TableRow>
              ))}
              {(!orders || orders.length === 0) && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-12">No orders yet</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </main>
    </div>
  )
}

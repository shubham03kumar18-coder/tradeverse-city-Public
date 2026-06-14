import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getAdminInquiries } from '@/app/actions/ebooks'
import { AdminSidebar } from '@/components/admin/admin-sidebar'
import { AdminInquiriesClient } from '@/components/admin/admin-inquiries-client'

export const metadata = { title: 'Inquiries — Admin' }

export default async function AdminInquiriesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('user_id', user.id)
    .single()

  if (!profile?.is_admin) redirect('/403')

  const { data: inquiries } = await getAdminInquiries()

  return (
    <div className="flex min-h-screen bg-background">
      <AdminSidebar />
      <main className="flex-1 p-6 lg:p-8 overflow-auto">
        <AdminInquiriesClient inquiries={inquiries ?? []} />
      </main>
    </div>
  )
}

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AdminSidebar } from '@/components/admin/admin-sidebar'
import { AdminEbooksClient } from '@/components/admin/admin-ebooks-client'

export const metadata = { title: 'Manage Ebooks — Admin' }

export default async function AdminEbooksPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin, id')
    .eq('user_id', user.id)
    .single()

  if (!profile?.is_admin) redirect('/403')

  const { data: ebooks } = await supabase
    .from('ebooks')
    .select('*')
    .order('created_at', { ascending: false })

  return (
    <div className="flex min-h-screen bg-background">
      <AdminSidebar />
      <main className="flex-1 p-6 lg:p-8 overflow-auto">
        <AdminEbooksClient ebooks={ebooks ?? []} adminProfileId={profile.id} />
      </main>
    </div>
  )
}

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/layout/navbar'
import { ProfileForm } from '@/components/dashboard/profile-form'

export const metadata = { title: 'Profile Settings — Tradeverse City' }

export default async function ProfileSettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login?next=/dashboard/profile-settings')

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, email, avatar_url')
    .eq('user_id', user.id)
    .single()

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Profile <span className="text-primary">Settings</span></h1>
          <p className="mt-1 text-muted-foreground">Manage your account information</p>
        </div>
        <ProfileForm
          profile={profile ?? { id: '', full_name: '', email: user.email ?? '', avatar_url: null }}
        />
      </main>
    </div>
  )
}

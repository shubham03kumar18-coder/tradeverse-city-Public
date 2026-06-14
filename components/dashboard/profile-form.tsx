'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader2 } from 'lucide-react'

const profileSchema = z.object({
  full_name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email(),
})

const passwordSchema = z.object({
  new_password: z.string().min(8, 'Password must be at least 8 characters'),
  confirm_password: z.string(),
}).refine(d => d.new_password === d.confirm_password, {
  message: 'Passwords do not match',
  path: ['confirm_password'],
})

interface ProfileFormProps {
  profile: { id: string; full_name: string; email: string; avatar_url: string | null }
}

export function ProfileForm({ profile }: ProfileFormProps) {
  const router = useRouter()
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const profileForm = useForm({ resolver: zodResolver(profileSchema), defaultValues: { full_name: profile.full_name, email: profile.email } })
  const passwordForm = useForm({ resolver: zodResolver(passwordSchema), defaultValues: { new_password: '', confirm_password: '' } })

  const onProfileSave = async (data: z.infer<typeof profileSchema>) => {
    const supabase = createClient()
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: data.full_name, updated_at: new Date().toISOString() })
      .eq('id', profile.id)
    if (error) setProfileMsg({ type: 'error', text: error.message })
    else { setProfileMsg({ type: 'success', text: 'Profile updated successfully!' }); router.refresh() }
  }

  const onPasswordChange = async (data: z.infer<typeof passwordSchema>) => {
    const supabase = createClient()
    const { error } = await supabase.auth.updateUser({ password: data.new_password })
    if (error) setPasswordMsg({ type: 'error', text: error.message })
    else { setPasswordMsg({ type: 'success', text: 'Password updated successfully!' }); passwordForm.reset() }
  }

  return (
    <div className="space-y-8">
      {/* Profile info */}
      <div className="rounded-lg border border-border bg-card p-6">
        <h2 className="text-base font-semibold mb-5">Personal Information</h2>
        <form onSubmit={profileForm.handleSubmit(onProfileSave)} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="full_name">Full Name</Label>
            <Input id="full_name" {...profileForm.register('full_name')} />
            {profileForm.formState.errors.full_name && (
              <p className="text-xs text-destructive">{profileForm.formState.errors.full_name.message}</p>
            )}
          </div>
          <div className="space-y-1">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" disabled {...profileForm.register('email')} className="opacity-50" />
            <p className="text-xs text-muted-foreground">Email cannot be changed directly.</p>
          </div>
          {profileMsg && (
            <p className={`text-sm ${profileMsg.type === 'success' ? 'text-emerald-400' : 'text-destructive'}`}>{profileMsg.text}</p>
          )}
          <Button type="submit" disabled={profileForm.formState.isSubmitting}>
            {profileForm.formState.isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving...</> : 'Save Changes'}
          </Button>
        </form>
      </div>

      {/* Change password */}
      <div className="rounded-lg border border-border bg-card p-6">
        <h2 className="text-base font-semibold mb-5">Change Password</h2>
        <form onSubmit={passwordForm.handleSubmit(onPasswordChange)} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="new_password">New Password</Label>
            <Input id="new_password" type="password" placeholder="••••••••" {...passwordForm.register('new_password')} />
            {passwordForm.formState.errors.new_password && (
              <p className="text-xs text-destructive">{passwordForm.formState.errors.new_password.message}</p>
            )}
          </div>
          <div className="space-y-1">
            <Label htmlFor="confirm_password">Confirm New Password</Label>
            <Input id="confirm_password" type="password" placeholder="••••••••" {...passwordForm.register('confirm_password')} />
            {passwordForm.formState.errors.confirm_password && (
              <p className="text-xs text-destructive">{passwordForm.formState.errors.confirm_password.message}</p>
            )}
          </div>
          {passwordMsg && (
            <p className={`text-sm ${passwordMsg.type === 'success' ? 'text-emerald-400' : 'text-destructive'}`}>{passwordMsg.text}</p>
          )}
          <Button type="submit" variant="outline" disabled={passwordForm.formState.isSubmitting}>
            {passwordForm.formState.isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Updating...</> : 'Update Password'}
          </Button>
        </form>
      </div>
    </div>
  )
}

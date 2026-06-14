'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { submitContactInquiry } from '@/app/actions/ebooks'
import { Loader2, CheckCircle } from 'lucide-react'

const schema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Invalid email'),
  phone: z.string().optional(),
  message: z.string().min(10, 'Message must be at least 10 characters'),
})

type FormValues = z.infer<typeof schema>

export function ContactForm() {
  const [success, setSuccess] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: FormValues) => {
    setServerError(null)
    const result = await submitContactInquiry(data)
    if (result.error) {
      setServerError(result.error)
    } else {
      setSuccess(true)
      reset()
    }
  }

  if (success) {
    return (
      <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-8 text-center space-y-3">
        <CheckCircle className="mx-auto h-10 w-10 text-emerald-400" />
        <p className="font-semibold text-lg">Message sent!</p>
        <p className="text-sm text-muted-foreground">We&apos;ll get back to you as soon as possible.</p>
        <Button variant="outline" onClick={() => setSuccess(false)}>Send another message</Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="name">Name *</Label>
          <Input id="name" placeholder="John Doe" {...register('name')} className={errors.name ? 'border-destructive' : ''} />
          {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
        </div>
        <div className="space-y-1">
          <Label htmlFor="email">Email *</Label>
          <Input id="email" type="email" placeholder="you@example.com" {...register('email')} className={errors.email ? 'border-destructive' : ''} />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="phone">Phone (optional)</Label>
        <Input id="phone" type="tel" placeholder="+91 98765 43210" {...register('phone')} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="message">Message *</Label>
        <Textarea id="message" rows={5} placeholder="Tell us how we can help..." {...register('message')} className={errors.message ? 'border-destructive' : ''} />
        {errors.message && <p className="text-xs text-destructive">{errors.message.message}</p>}
      </div>
      {serverError && (
        <div className="rounded-md bg-destructive/10 border border-destructive/20 px-3 py-2 text-sm text-destructive">{serverError}</div>
      )}
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Sending...</> : 'Send Message'}
      </Button>
    </form>
  )
}

'use server'

import crypto from 'crypto'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { sendPaymentConfirmationEmail } from '@/app/actions/email'

export async function createRazorpayOrder(ebookId: string) {
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return { error: 'You must be signed in to purchase.' }
  }

  // Get profile
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (profileError || !profile) {
    return { error: 'Profile not found. Please complete your account setup.' }
  }

  // Get ebook
  const { data: ebook, error: ebookError } = await supabase
    .from('ebooks')
    .select('id, title, price, is_active')
    .eq('id', ebookId)
    .single()

  if (ebookError || !ebook) {
    return { error: 'Ebook not found.' }
  }
  if (!ebook.is_active) {
    return { error: 'This ebook is currently unavailable.' }
  }

  // Check duplicate purchase
  const { data: existingPurchase } = await supabase
    .from('purchases')
    .select('id, payment_status')
    .eq('user_id', profile.id)
    .eq('ebook_id', ebookId)
    .eq('payment_status', 'completed')
    .maybeSingle()

  if (existingPurchase) {
    return { error: 'You have already purchased this ebook.' }
  }

  // Create Razorpay order
  const Razorpay = (await import('razorpay')).default
  const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID!,
    key_secret: process.env.RAZORPAY_KEY_SECRET!,
  })

  const receipt = `ebook_${ebookId.slice(0, 8)}_${Date.now()}`
  const amountPaise = Math.round(ebook.price * 100)

  const order = await razorpay.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt,
    notes: { ebookId, userId: profile.id },
  })

  // Upsert pending purchase record (handle duplicate pending from failed attempts)
  const adminClient = await createAdminClient()
  await adminClient
    .from('purchases')
    .upsert(
      {
        user_id: profile.id,
        ebook_id: ebookId,
        order_id: order.id,
        payment_id: '',
        amount: ebook.price,
        payment_status: 'pending',
      },
      { onConflict: 'user_id,ebook_id' },
    )

  return {
    orderId: order.id,
    keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!,
    amount: amountPaise,
    currency: 'INR',
    ebookTitle: ebook.title,
  }
}

export async function verifyPaymentSignature({
  orderId,
  paymentId,
  signature,
  ebookId,
}: {
  orderId: string
  paymentId: string
  signature: string
  ebookId: string
}) {
  // CRITICAL: verify HMAC-SHA256 signature
  const body = `${orderId}|${paymentId}`
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
    .update(body)
    .digest('hex')

  if (expectedSignature !== signature) {
    return { error: 'Invalid payment signature. Payment verification failed.' }
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized.' }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, email')
    .eq('user_id', user.id)
    .single()

  if (!profile) return { error: 'Profile not found.' }

  const adminClient = await createAdminClient()

  // Update purchase to completed
  const { data: purchase, error: updateError } = await adminClient
    .from('purchases')
    .update({ payment_id: paymentId, payment_status: 'completed' })
    .eq('order_id', orderId)
    .eq('user_id', profile.id)
    .select('id, amount, ebooks(title)')
    .single()

  if (updateError || !purchase) {
    await adminClient
      .from('purchases')
      .update({ payment_status: 'failed' })
      .eq('order_id', orderId)
    return { error: 'Failed to confirm purchase. Please contact support.' }
  }

  const ebookTitle = (purchase.ebooks as any)?.title ?? 'Ebook'

  // Send email non-blocking
  sendPaymentConfirmationEmail({
    userName: profile.full_name,
    userEmail: profile.email,
    ebookTitle,
    orderId,
    amount: purchase.amount,
    purchaseDate: new Date().toLocaleDateString('en-IN', {
      year: 'numeric', month: 'long', day: 'numeric',
    }),
  }).catch(() => {}) // graceful failure

  return { success: true }
}

export async function checkUserHasPurchase(ebookId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { hasPurchased: false }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!profile) return { hasPurchased: false }

  const { data } = await supabase
    .from('purchases')
    .select('id')
    .eq('user_id', profile.id)
    .eq('ebook_id', ebookId)
    .eq('payment_status', 'completed')
    .maybeSingle()

  return { hasPurchased: !!data }
}

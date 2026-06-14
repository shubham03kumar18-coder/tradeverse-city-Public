'use server'

import { revalidatePath } from 'next/cache'
import { createClient, createAdminClient } from '@/lib/supabase/server'

function generateSlug(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim()
}

export async function getEbooks(includeInactive = false) {
  const supabase = await createClient()
  let query = supabase
    .from('ebooks')
    .select('*')
    .order('created_at', { ascending: false })

  if (!includeInactive) {
    query = query.eq('is_active', true)
  }

  const { data, error } = await query
  if (error) return { error: error.message, data: null }
  return { data, error: null }
}

export async function getEbookBySlug(slug: string) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('ebooks')
    .select('*')
    .eq('slug', slug)
    .single()

  if (error) return { error: error.message, data: null }
  return { data, error: null }
}

export async function getCoverImageUrl(path: string) {
  const supabase = await createClient()
  const { data } = supabase.storage.from('ebook-covers').getPublicUrl(path)
  return data.publicUrl
}

export async function getSignedPdfUrl(ebookId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized', url: null }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!profile) return { error: 'Profile not found', url: null }

  const { data: purchase } = await supabase
    .from('purchases')
    .select('id')
    .eq('user_id', profile.id)
    .eq('ebook_id', ebookId)
    .eq('payment_status', 'completed')
    .maybeSingle()

  if (!purchase) return { error: 'Access denied — no purchase found', url: null }

  const { data: ebook } = await supabase
    .from('ebooks')
    .select('pdf_path')
    .eq('id', ebookId)
    .single()

  if (!ebook) return { error: 'Ebook not found', url: null }

  const adminClient = await createAdminClient()
  const { data: signed, error: signedError } = await adminClient
    .storage
    .from('ebook-pdfs')
    .createSignedUrl(ebook.pdf_path, 60 * 60 * 24 * 7) // 7 days

  if (signedError) return { error: signedError.message, url: null }

  // Update accessed_at
  await adminClient
    .from('purchases')
    .update({ accessed_at: new Date().toISOString() })
    .eq('id', purchase.id)

  return { url: signed.signedUrl, error: null }
}

export async function getUserPurchases() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { data: null, error: 'Unauthorized' }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!profile) return { data: null, error: 'Profile not found' }

  const { data, error } = await supabase
    .from('purchases')
    .select('*, ebooks(*)')
    .eq('user_id', profile.id)
    .order('purchased_at', { ascending: false })

  if (error) return { data: null, error: error.message }
  return { data, error: null }
}

// Admin: create ebook
export async function createEbook(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, is_admin')
    .eq('user_id', user.id)
    .single()

  if (!profile?.is_admin) return { error: 'Admin access required' }

  const title = formData.get('title') as string
  const slug = (formData.get('slug') as string) || generateSlug(title)
  const description = formData.get('description') as string
  const short_description = formData.get('short_description') as string
  const category = formData.get('category') as string
  const price = parseFloat(formData.get('price') as string)
  const is_featured = formData.get('is_featured') === 'true'
  const coverFile = formData.get('cover') as File | null
  const pdfFile = formData.get('pdf') as File | null

  if (!title || !description || !category || isNaN(price) || !coverFile || !pdfFile) {
    return { error: 'All fields including cover and PDF are required.' }
  }

  const ebookId = crypto.randomUUID()

  const adminClient = await createAdminClient()

  // Upload cover
  const coverExt = coverFile.name.split('.').pop()
  const coverPath = `ebooks/${ebookId}/cover.${coverExt}`
  const { error: coverErr } = await adminClient.storage
    .from('ebook-covers')
    .upload(coverPath, coverFile, { contentType: coverFile.type, upsert: true })
  if (coverErr) return { error: `Cover upload failed: ${coverErr.message}` }

  // Upload PDF
  const pdfPath = `ebooks/${ebookId}/content.pdf`
  const { error: pdfErr } = await adminClient.storage
    .from('ebook-pdfs')
    .upload(pdfPath, pdfFile, { contentType: 'application/pdf', upsert: true })
  if (pdfErr) return { error: `PDF upload failed: ${pdfErr.message}` }

  const { error: insertErr } = await adminClient.from('ebooks').insert({
    id: ebookId,
    title,
    slug,
    description,
    short_description,
    category,
    price,
    is_featured,
    cover_image_path: coverPath,
    pdf_path: pdfPath,
    is_active: true,
    created_by: profile.id,
  })

  if (insertErr) return { error: insertErr.message }

  revalidatePath('/admin/ebooks')
  revalidatePath('/catalog')
  return { success: true }
}

// Admin: update ebook
export async function updateEbook(ebookId: string, formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, is_admin')
    .eq('user_id', user.id)
    .single()

  if (!profile?.is_admin) return { error: 'Admin access required' }

  const adminClient = await createAdminClient()

  const title = formData.get('title') as string
  const slug = formData.get('slug') as string
  const description = formData.get('description') as string
  const short_description = formData.get('short_description') as string
  const category = formData.get('category') as string
  const price = parseFloat(formData.get('price') as string)
  const is_featured = formData.get('is_featured') === 'true'
  const coverFile = formData.get('cover') as File | null
  const pdfFile = formData.get('pdf') as File | null

  const updates: Record<string, unknown> = {
    title, slug, description, short_description, category, price, is_featured,
    updated_at: new Date().toISOString(),
  }

  if (coverFile && coverFile.size > 0) {
    const coverExt = coverFile.name.split('.').pop()
    const coverPath = `ebooks/${ebookId}/cover.${coverExt}`
    await adminClient.storage.from('ebook-covers').upload(coverPath, coverFile, { upsert: true })
    updates.cover_image_path = coverPath
  }

  if (pdfFile && pdfFile.size > 0) {
    const pdfPath = `ebooks/${ebookId}/content.pdf`
    await adminClient.storage.from('ebook-pdfs').upload(pdfPath, pdfFile, { upsert: true })
    updates.pdf_path = pdfPath
  }

  const { error } = await adminClient.from('ebooks').update(updates).eq('id', ebookId)
  if (error) return { error: error.message }

  revalidatePath('/admin/ebooks')
  revalidatePath('/catalog')
  return { success: true }
}

export async function toggleEbookActive(ebookId: string, isActive: boolean) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('user_id', user.id)
    .single()

  if (!profile?.is_admin) return { error: 'Admin access required' }

  const adminClient = await createAdminClient()
  const { error } = await adminClient
    .from('ebooks')
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq('id', ebookId)

  if (error) return { error: error.message }

  revalidatePath('/admin/ebooks')
  return { success: true }
}

export async function deleteEbook(ebookId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('user_id', user.id)
    .single()

  if (!profile?.is_admin) return { error: 'Admin access required' }

  const adminClient = await createAdminClient()
  const { error } = await adminClient.from('ebooks').delete().eq('id', ebookId)
  if (error) return { error: error.message }

  revalidatePath('/admin/ebooks')
  revalidatePath('/catalog')
  return { success: true }
}

// Admin: stats
export async function getAdminStats() {
  const adminClient = await createAdminClient()

  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
  const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()

  const [purchases, ebooks, profiles, inquiries] = await Promise.all([
    adminClient.from('purchases').select('amount, payment_status, purchased_at'),
    adminClient.from('ebooks').select('id'),
    adminClient.from('profiles').select('id'),
    adminClient.from('contact_inquiries').select('id, status'),
  ])

  const completed = (purchases.data ?? []).filter(p => p.payment_status === 'completed')
  const totalRevenue = completed.reduce((s, p) => s + Number(p.amount), 0)
  const monthRevenue = completed
    .filter(p => p.purchased_at >= startOfMonth)
    .reduce((s, p) => s + Number(p.amount), 0)
  const weekRevenue = completed
    .filter(p => p.purchased_at >= startOfWeek)
    .reduce((s, p) => s + Number(p.amount), 0)
  const avgOrder = completed.length ? totalRevenue / completed.length : 0

  return {
    totalRevenue,
    monthRevenue,
    weekRevenue,
    avgOrder,
    totalSold: completed.length,
    totalEbooks: ebooks.data?.length ?? 0,
    totalUsers: profiles.data?.length ?? 0,
    newInquiries: (inquiries.data ?? []).filter(i => i.status === 'new').length,
  }
}

export async function getAdminOrders() {
  const adminClient = await createAdminClient()
  const { data, error } = await adminClient
    .from('purchases')
    .select('*, profiles(full_name, email), ebooks(title)')
    .order('purchased_at', { ascending: false })
  if (error) return { data: null, error: error.message }
  return { data, error: null }
}

export async function getAdminInquiries() {
  const adminClient = await createAdminClient()
  const { data, error } = await adminClient
    .from('contact_inquiries')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) return { data: null, error: error.message }
  return { data, error: null }
}

export async function updateInquiryStatus(id: string, status: string) {
  const adminClient = await createAdminClient()
  const { error } = await adminClient
    .from('contact_inquiries')
    .update({ status })
    .eq('id', id)
  if (error) return { error: error.message }
  revalidatePath('/admin/inquiries')
  return { success: true }
}

export async function deleteInquiry(id: string) {
  const adminClient = await createAdminClient()
  const { error } = await adminClient.from('contact_inquiries').delete().eq('id', id)
  if (error) return { error: error.message }
  revalidatePath('/admin/inquiries')
  return { success: true }
}

export async function submitContactInquiry(formData: {
  name: string
  email: string
  phone?: string
  message: string
}) {
  const supabase = await createClient()
  const { error } = await supabase.from('contact_inquiries').insert(formData)
  if (error) return { error: error.message }
  return { success: true }
}

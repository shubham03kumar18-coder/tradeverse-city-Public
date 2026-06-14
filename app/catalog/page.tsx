import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/layout/navbar'
import { CatalogClient } from '@/components/ebooks/catalog-client'

export const metadata = {
  title: 'Catalog — Tradeverse City',
  description: 'Browse our premium collection of trading education ebooks.',
}

export default async function CatalogPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Fetch all active ebooks
  const { data: ebooks } = await supabase
    .from('ebooks')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false })

  // If logged in, get their purchases
  let purchasedIds: Set<string> = new Set()
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', user.id)
      .single()

    if (profile) {
      const { data: purchases } = await supabase
        .from('purchases')
        .select('ebook_id')
        .eq('user_id', profile.id)
        .eq('payment_status', 'completed')

      purchasedIds = new Set((purchases ?? []).map(p => p.ebook_id))
    }
  }

  const ebooksWithPurchase = (ebooks ?? []).map(e => ({
    ...e,
    hasPurchased: purchasedIds.has(e.id),
  }))

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <CatalogClient
        ebooks={ebooksWithPurchase}
        isLoggedIn={!!user}
        userName={user?.user_metadata?.full_name}
        userEmail={user?.email}
      />
    </div>
  )
}

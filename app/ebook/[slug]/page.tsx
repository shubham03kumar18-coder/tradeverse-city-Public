import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/layout/navbar'
import { BuyButton } from '@/components/ebooks/buy-button'
import { Badge } from '@/components/ui/badge'
import { BookOpen, FileText, Tag } from 'lucide-react'

interface EbookDetailPageProps {
  params: Promise<{ slug: string }>
}

function getCoverUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/ebook-covers/${path}`
}

export async function generateMetadata({ params }: EbookDetailPageProps) {
  const { slug } = await params
  const supabase = await createClient()
  const { data: ebook } = await supabase.from('ebooks').select('title, short_description').eq('slug', slug).single()
  return {
    title: ebook ? `${ebook.title} — Tradeverse City` : 'Ebook — Tradeverse City',
    description: ebook?.short_description ?? '',
  }
}

export default async function EbookDetailPage({ params }: EbookDetailPageProps) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: ebook } = await supabase
    .from('ebooks')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .single()

  if (!ebook) notFound()

  const { data: { user } } = await supabase.auth.getUser()

  let hasPurchased = false
  if (user) {
    const { data: profile } = await supabase.from('profiles').select('id').eq('user_id', user.id).single()
    if (profile) {
      const { data: purchase } = await supabase
        .from('purchases')
        .select('id')
        .eq('user_id', profile.id)
        .eq('ebook_id', ebook.id)
        .eq('payment_status', 'completed')
        .maybeSingle()
      hasPurchased = !!purchase
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        {/* Breadcrumb */}
        <nav className="mb-8 flex items-center gap-2 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground">Home</Link>
          <span>/</span>
          <Link href="/catalog" className="hover:text-foreground">Catalog</Link>
          <span>/</span>
          <span className="text-foreground truncate">{ebook.title}</span>
        </nav>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-3">
          {/* Cover */}
          <div className="lg:col-span-1">
            <div className="sticky top-24">
              <div className="aspect-[3/4] overflow-hidden rounded-lg border border-border bg-muted relative">
                {ebook.cover_image_path ? (
                  <Image
                    src={getCoverUrl(ebook.cover_image_path)}
                    alt={ebook.title}
                    fill
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 33vw"
                    priority
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <BookOpen className="h-24 w-24 text-muted-foreground/20" />
                  </div>
                )}
              </div>

              {/* Purchase card */}
              <div className="mt-6 rounded-lg border border-border bg-card p-6 space-y-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-3xl font-bold text-primary">₹{Number(ebook.price).toFixed(0)}</span>
                  <span className="text-xs text-muted-foreground">One-time purchase</span>
                </div>
                <BuyButton
                  ebookId={ebook.id}
                  ebookSlug={ebook.slug}
                  price={ebook.price}
                  isLoggedIn={!!user}
                  hasPurchased={hasPurchased}
                  ebookTitle={ebook.title}
                  userName={user?.user_metadata?.full_name}
                  userEmail={user?.email}
                  className="w-full"
                />
                <ul className="text-xs text-muted-foreground space-y-1.5">
                  <li className="flex items-center gap-1.5"><span className="text-primary">✓</span> Instant digital access</li>
                  <li className="flex items-center gap-1.5"><span className="text-primary">✓</span> Read online anytime</li>
                  <li className="flex items-center gap-1.5"><span className="text-primary">✓</span> Secure payment via Razorpay</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Details */}
          <div className="lg:col-span-2 space-y-8">
            <div>
              <Badge variant="outline" className="mb-3 capitalize">
                {ebook.category?.replace(/-/g, ' ')}
              </Badge>
              <h1 className="text-3xl font-bold leading-tight text-balance">{ebook.title}</h1>
              {ebook.short_description && (
                <p className="mt-3 text-lg text-muted-foreground">{ebook.short_description}</p>
              )}
            </div>

            {/* Meta */}
            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground border-t border-border pt-6">
              {ebook.total_pages && (
                <div className="flex items-center gap-1.5">
                  <FileText className="h-4 w-4 text-primary" />
                  {ebook.total_pages} pages
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <Tag className="h-4 w-4 text-primary" />
                {ebook.category?.replace(/-/g, ' ')}
              </div>
            </div>

            {/* Description */}
            <div className="prose prose-sm prose-invert max-w-none">
              <h2 className="text-base font-semibold text-foreground mb-3">About This Ebook</h2>
              <p className="text-muted-foreground leading-relaxed whitespace-pre-line">{ebook.description}</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

import { redirect } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/layout/navbar'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { BookOpen } from 'lucide-react'

export const metadata = { title: 'My Library — Tradeverse City' }

function getCoverUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/ebook-covers/${path}`
}

export default async function MyLibraryPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login?next=/dashboard/my-library')

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('user_id', user.id)
    .single()

  let purchasedEbooks: Array<{ id: string; title: string; slug: string; cover_image_path: string; category: string; purchased_at: string }> = []

  if (profile) {
    const { data } = await supabase
      .from('purchases')
      .select('purchased_at, ebooks(id, title, slug, cover_image_path, category)')
      .eq('user_id', profile.id)
      .eq('payment_status', 'completed')
      .order('purchased_at', { ascending: false })

    purchasedEbooks = (data ?? []).map(p => ({
      ...(p.ebooks as any),
      purchased_at: p.purchased_at,
    }))
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-10 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">My <span className="text-primary">Library</span></h1>
            <p className="mt-1 text-muted-foreground">{purchasedEbooks.length} ebook{purchasedEbooks.length !== 1 ? 's' : ''} in your collection</p>
          </div>
          <Button variant="outline" asChild>
            <Link href="/catalog">Browse More</Link>
          </Button>
        </div>

        {purchasedEbooks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed border-border rounded-lg">
            <BookOpen className="h-14 w-14 text-muted-foreground/20 mb-4" />
            <p className="text-lg font-medium">No ebooks yet</p>
            <p className="text-muted-foreground text-sm mt-1">Purchase ebooks from the catalog to start learning.</p>
            <Button className="mt-6" asChild>
              <Link href="/catalog">Browse Catalog</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {purchasedEbooks.map(ebook => (
              <div key={ebook.id} className="group flex flex-col rounded-lg border border-border bg-card overflow-hidden hover:border-primary/40 transition-colors">
                <div className="aspect-[3/4] relative overflow-hidden bg-muted">
                  {ebook.cover_image_path ? (
                    <Image
                      src={getCoverUrl(ebook.cover_image_path)}
                      alt={ebook.title}
                      fill
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <BookOpen className="h-16 w-16 text-muted-foreground/20" />
                    </div>
                  )}
                </div>
                <div className="p-4 flex flex-col gap-3">
                  <div>
                    <Badge variant="outline" className="mb-2 text-xs capitalize">
                      {ebook.category?.replace(/-/g, ' ')}
                    </Badge>
                    <h3 className="font-semibold text-sm leading-tight line-clamp-2">{ebook.title}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Purchased {new Date(ebook.purchased_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                  <Button size="sm" asChild>
                    <Link href={`/ebook/${ebook.slug}/read`}>
                      <BookOpen className="mr-1.5 h-3.5 w-3.5" />
                      Read Now
                    </Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

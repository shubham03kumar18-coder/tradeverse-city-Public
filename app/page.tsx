import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/layout/navbar'
import { Button } from '@/components/ui/button'
import { BookOpen, ShieldCheck, TrendingUp, Users } from 'lucide-react'

export default async function HomePage() {
  const supabase = await createClient()
  const { data: ebooks } = await supabase
    .from('ebooks')
    .select('id, title, slug, short_description, cover_image_path, category, price, is_featured')
    .eq('is_active', true)
    .eq('is_featured', true)
    .limit(3)

  const features = [
    { icon: TrendingUp, title: 'Expert-Curated Content', desc: 'Every ebook is carefully reviewed by professional traders with years of market experience.' },
    { icon: ShieldCheck, title: 'Secure & Instant Access', desc: 'Payments via Razorpay. Instant access after purchase — read in your browser anytime.' },
    { icon: BookOpen, title: 'All Trading Styles', desc: 'Technical analysis, psychology, risk management, options, crypto, and more.' },
    { icon: Users, title: 'Built for All Levels', desc: 'Whether you\'re a beginner or a seasoned trader, we have material to sharpen your edge.' },
  ]

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-24 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-4 py-1.5 text-xs text-primary font-medium mb-8">
          <TrendingUp className="h-3.5 w-3.5" />
          Premium Trading Education
        </div>
        <h1 className="text-5xl font-bold tracking-tight text-balance leading-tight md:text-6xl">
          Master the Markets with<br />
          <span className="text-primary">Tradeverse City</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground leading-relaxed">
          Premium ebooks on technical analysis, trading psychology, risk management, and more.
          Written by traders, for traders.
        </p>
        <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Button size="lg" asChild>
            <Link href="/catalog">Browse Catalog</Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/auth/signup">Start Learning Free</Link>
          </Button>
        </div>
      </section>

      {/* Featured Ebooks */}
      {ebooks && ebooks.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16 border-t border-border">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">Featured Ebooks</h2>
              <p className="text-muted-foreground text-sm mt-1">Hand-picked by our editorial team</p>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/catalog">View all &rarr;</Link>
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {ebooks.map(ebook => (
              <Link
                key={ebook.id}
                href={`/ebook/${ebook.slug}`}
                className="group rounded-lg border border-border bg-card overflow-hidden hover:border-primary/40 transition-colors"
              >
                <div className="aspect-[3/4] bg-muted relative overflow-hidden">
                  {ebook.cover_image_path ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/ebook-covers/${ebook.cover_image_path}`}
                      alt={ebook.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <BookOpen className="h-16 w-16 text-muted-foreground/20" />
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <p className="text-xs text-muted-foreground capitalize mb-1">{ebook.category?.replace(/-/g, ' ')}</p>
                  <h3 className="font-semibold text-sm leading-tight group-hover:text-primary transition-colors">{ebook.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{ebook.short_description}</p>
                  <p className="mt-3 text-primary font-bold">₹{Number(ebook.price).toFixed(0)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16 border-t border-border">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-bold">Why Tradeverse City?</h2>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(f => (
            <div key={f.title} className="rounded-lg border border-border bg-card p-5">
              <div className="mb-3 inline-block rounded-md bg-primary/10 p-2">
                <f.icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-semibold text-sm mb-1">{f.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16 border-t border-border">
        <div className="rounded-lg border border-primary/20 bg-primary/5 p-10 text-center">
          <h2 className="text-2xl font-bold text-balance">Start Your Trading Education Today</h2>
          <p className="mt-2 text-muted-foreground text-sm">Join traders who are already sharpening their edge with Tradeverse City.</p>
          <Button className="mt-6" size="lg" asChild>
            <Link href="/catalog">Explore Catalog</Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">
        <p>&copy; {new Date().getFullYear()} Tradeverse City. All rights reserved.</p>
        <div className="mt-2 flex justify-center gap-4">
          <Link href="/catalog" className="hover:text-foreground transition-colors">Catalog</Link>
          <Link href="/contact" className="hover:text-foreground transition-colors">Contact</Link>
          <Link href="/auth/login" className="hover:text-foreground transition-colors">Sign In</Link>
          <Link href="/auth/signup" className="hover:text-foreground transition-colors">Sign Up</Link>
        </div>
      </footer>
    </div>
  )
}

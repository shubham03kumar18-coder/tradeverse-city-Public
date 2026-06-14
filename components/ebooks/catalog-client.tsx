'use client'

import { useState, useMemo } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { BuyButton } from '@/components/ebooks/buy-button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { EbookWithPurchase } from '@/lib/types/supabase'
import { Search, BookOpen } from 'lucide-react'

const CATEGORIES = [
  { value: 'all', label: 'All Categories' },
  { value: 'technical-analysis', label: 'Technical Analysis' },
  { value: 'trading-psychology', label: 'Trading Psychology' },
  { value: 'risk-management', label: 'Risk Management' },
  { value: 'fundamental-analysis', label: 'Fundamental Analysis' },
  { value: 'options-trading', label: 'Options Trading' },
  { value: 'crypto-trading', label: 'Crypto Trading' },
  { value: 'forex-trading', label: 'Forex Trading' },
]

interface CatalogClientProps {
  ebooks: EbookWithPurchase[]
  isLoggedIn: boolean
  userName?: string
  userEmail?: string
}

function getCoverUrl(path: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  return `${url}/storage/v1/object/public/ebook-covers/${path}`
}

export function CatalogClient({ ebooks, isLoggedIn, userName, userEmail }: CatalogClientProps) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [sort, setSort] = useState('newest')

  const filtered = useMemo(() => {
    let result = ebooks
    if (category !== 'all') result = result.filter(e => e.category === category)
    if (search) {
      const q = search.toLowerCase()
      result = result.filter(e =>
        e.title.toLowerCase().includes(q) || e.short_description?.toLowerCase().includes(q),
      )
    }
    if (sort === 'price-asc') result = [...result].sort((a, b) => a.price - b.price)
    if (sort === 'price-desc') result = [...result].sort((a, b) => b.price - a.price)
    if (sort === 'newest') result = [...result].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    return result
  }, [ebooks, category, search, sort])

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      {/* Header */}
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight text-balance">
          Trading Education <span className="text-primary">Catalog</span>
        </h1>
        <p className="mt-2 text-muted-foreground">
          {ebooks.length} premium ebook{ebooks.length !== 1 ? 's' : ''} — master the markets
        </p>
      </div>

      {/* Filters */}
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search ebooks..."
            className="pl-9"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-full sm:w-52">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map(c => (
              <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest First</SelectItem>
            <SelectItem value="price-asc">Price: Low to High</SelectItem>
            <SelectItem value="price-desc">Price: High to Low</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <BookOpen className="h-12 w-12 text-muted-foreground/30 mb-4" />
          <p className="text-muted-foreground">No ebooks found matching your criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map(ebook => (
            <div
              key={ebook.id}
              className="group flex flex-col rounded-lg border border-border bg-card overflow-hidden hover:border-primary/40 transition-colors"
            >
              {/* Cover */}
              <Link href={`/ebook/${ebook.slug}`} className="block aspect-[3/4] overflow-hidden bg-muted relative">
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
                {ebook.is_featured && (
                  <div className="absolute top-2 left-2">
                    <Badge className="bg-primary text-primary-foreground text-xs">Featured</Badge>
                  </div>
                )}
              </Link>

              {/* Info */}
              <div className="flex flex-col flex-1 p-4 gap-3">
                <div className="flex-1">
                  <Badge variant="outline" className="mb-2 text-xs capitalize">
                    {ebook.category?.replace(/-/g, ' ')}
                  </Badge>
                  <Link href={`/ebook/${ebook.slug}`}>
                    <h3 className="font-semibold text-sm leading-tight hover:text-primary transition-colors line-clamp-2">
                      {ebook.title}
                    </h3>
                  </Link>
                  {ebook.short_description && (
                    <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                      {ebook.short_description}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-lg font-bold text-primary">
                    ₹{Number(ebook.price).toFixed(0)}
                  </span>
                  <BuyButton
                    ebookId={ebook.id}
                    ebookSlug={ebook.slug}
                    price={ebook.price}
                    isLoggedIn={isLoggedIn}
                    hasPurchased={ebook.hasPurchased ?? false}
                    ebookTitle={ebook.title}
                    userName={userName}
                    userEmail={userEmail}
                    className="text-xs h-8 px-3"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  )
}

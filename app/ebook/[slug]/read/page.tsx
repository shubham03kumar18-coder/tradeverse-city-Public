import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getSignedPdfUrl } from '@/app/actions/ebooks'
import { EbookReader } from '@/components/ebooks/ebook-reader'

interface EbookReadPageProps {
  params: Promise<{ slug: string }>
}

export default async function EbookReadPage({ params }: EbookReadPageProps) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(`/auth/login?next=/ebook/${slug}/read`)

  const { data: ebook } = await supabase
    .from('ebooks')
    .select('*')
    .eq('slug', slug)
    .single()

  if (!ebook) notFound()

  const { url, error } = await getSignedPdfUrl(ebook.id)

  if (error || !url) {
    redirect(`/ebook/${slug}?error=access_denied`)
  }

  return (
    <EbookReader
      ebook={ebook}
      pdfUrl={url}
      coverUrl={
        ebook.cover_image_path
          ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/ebook-covers/${ebook.cover_image_path}`
          : null
      }
    />
  )
}

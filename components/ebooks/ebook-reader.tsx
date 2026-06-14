'use client'

import { useState, useCallback } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import type { Ebook } from '@/lib/types/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, BookOpen, ArrowLeft } from 'lucide-react'

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString()

interface EbookReaderProps {
  ebook: Ebook
  pdfUrl: string
  coverUrl: string | null
}

export function EbookReader({ ebook, pdfUrl, coverUrl }: EbookReaderProps) {
  const [numPages, setNumPages] = useState<number>(0)
  const [pageNumber, setPageNumber] = useState(1)
  const [scale, setScale] = useState(1.0)
  const [pageInput, setPageInput] = useState('1')
  const [loading, setLoading] = useState(true)

  const onDocumentLoadSuccess = useCallback(({ numPages }: { numPages: number }) => {
    setNumPages(numPages)
    setLoading(false)
  }, [])

  const goToPage = (n: number) => {
    const clamped = Math.min(Math.max(1, n), numPages)
    setPageNumber(clamped)
    setPageInput(String(clamped))
  }

  const progress = numPages ? Math.round((pageNumber / numPages) * 100) : 0

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Main PDF area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="flex items-center gap-3 border-b border-border bg-card px-4 py-2 shrink-0">
          <Button variant="ghost" size="sm" asChild className="h-8 px-2">
            <Link href="/dashboard/my-library">
              <ArrowLeft className="h-4 w-4 mr-1" />
              Library
            </Link>
          </Button>

          <div className="h-4 w-px bg-border" />

          <h1 className="flex-1 truncate text-sm font-medium">{ebook.title}</h1>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setScale(s => Math.max(0.5, s - 0.1))}
              title="Zoom out"
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            <span className="text-xs text-muted-foreground w-12 text-center">{Math.round(scale * 100)}%</span>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setScale(s => Math.min(2.5, s + 0.1))}
              title="Zoom in"
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
          </div>

          <div className="h-4 w-px bg-border" />

          {/* Page nav */}
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => goToPage(pageNumber - 1)}
              disabled={pageNumber <= 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="flex items-center gap-1 text-xs">
              <Input
                className="h-7 w-12 text-center text-xs px-1"
                value={pageInput}
                onChange={e => setPageInput(e.target.value)}
                onBlur={() => goToPage(parseInt(pageInput) || 1)}
                onKeyDown={e => e.key === 'Enter' && goToPage(parseInt(pageInput) || 1)}
              />
              <span className="text-muted-foreground">/ {numPages}</span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => goToPage(pageNumber + 1)}
              disabled={pageNumber >= numPages}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Progress bar */}
        <Progress value={progress} className="h-0.5 rounded-none" />

        {/* PDF Viewer */}
        <ScrollArea className="flex-1">
          <div className="flex justify-center py-6 px-4">
            {loading && (
              <div className="flex items-center justify-center h-96 text-muted-foreground">
                <BookOpen className="h-8 w-8 animate-pulse mr-2" />
                Loading document...
              </div>
            )}
            <Document
              file={pdfUrl}
              onLoadSuccess={onDocumentLoadSuccess}
              loading=""
              error={
                <div className="flex items-center justify-center h-96 text-destructive">
                  Failed to load PDF. Please refresh.
                </div>
              }
            >
              <Page
                pageNumber={pageNumber}
                scale={scale}
                renderTextLayer
                renderAnnotationLayer
                className="shadow-2xl"
              />
            </Document>
          </div>
        </ScrollArea>
      </div>

      {/* Sidebar */}
      <div className="hidden lg:flex w-64 flex-col border-l border-border bg-card shrink-0">
        <div className="p-4 border-b border-border">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Book Info</h2>
        </div>
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-4">
            {coverUrl && (
              <div className="aspect-[3/4] relative rounded-md overflow-hidden border border-border">
                <Image src={coverUrl} alt={ebook.title} fill className="object-cover" sizes="224px" />
              </div>
            )}
            <div>
              <h3 className="font-semibold text-sm leading-tight">{ebook.title}</h3>
              <p className="mt-1 text-xs text-muted-foreground capitalize">
                {ebook.category?.replace(/-/g, ' ')}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Progress</span>
                <span className="font-medium text-primary">{progress}%</span>
              </div>
              <Progress value={progress} className="h-1.5" />
              <p className="text-xs text-muted-foreground">
                Page {pageNumber} of {numPages}
              </p>
            </div>

            {ebook.total_pages && (
              <div className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{ebook.total_pages}</span> total pages
              </div>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}

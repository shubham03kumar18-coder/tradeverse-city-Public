'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { createEbook, toggleEbookActive, deleteEbook } from '@/app/actions/ebooks'
import type { Ebook } from '@/lib/types/supabase'
import { Plus, Pencil, Trash2, Search, Loader2 } from 'lucide-react'
import { Checkbox } from '@/components/ui/checkbox'

const CATEGORIES = [
  { value: 'technical-analysis', label: 'Technical Analysis' },
  { value: 'trading-psychology', label: 'Trading Psychology' },
  { value: 'risk-management', label: 'Risk Management' },
  { value: 'fundamental-analysis', label: 'Fundamental Analysis' },
  { value: 'options-trading', label: 'Options Trading' },
  { value: 'crypto-trading', label: 'Crypto Trading' },
  { value: 'forex-trading', label: 'Forex Trading' },
]

const ebookSchema = z.object({
  title: z.string().min(3, 'Title is required'),
  slug: z.string().min(3, 'Slug is required').regex(/^[a-z0-9-]+$/, 'Slug: lowercase letters, numbers, hyphens only'),
  short_description: z.string().max(200).optional(),
  description: z.string().min(10, 'Description is required'),
  category: z.string().min(1, 'Category is required'),
  price: z.coerce.number().min(1, 'Price must be positive'),
  is_featured: z.boolean().optional(),
})

type EbookFormValues = z.infer<typeof ebookSchema>

function slugify(title: string) {
  return title.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').trim()
}

interface AdminEbooksClientProps {
  ebooks: Ebook[]
  adminProfileId: string
}

export function AdminEbooksClient({ ebooks: initial, adminProfileId }: AdminEbooksClientProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [search, setSearch] = useState('')
  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [pdfFile, setPdfFile] = useState<File | null>(null)

  const form = useForm<EbookFormValues>({
    resolver: zodResolver(ebookSchema),
    defaultValues: { is_featured: false },
  })

  const filtered = initial.filter(e =>
    e.title.toLowerCase().includes(search.toLowerCase()),
  )

  const onSubmit = async (data: EbookFormValues) => {
    setUploadError(null)
    if (!coverFile) { setUploadError('Cover image is required.'); return }
    if (!pdfFile) { setUploadError('PDF file is required.'); return }

    setUploading(true)
    const formData = new FormData()
    Object.entries(data).forEach(([k, v]) => formData.append(k, String(v ?? '')))
    formData.append('cover', coverFile)
    formData.append('pdf', pdfFile)
    formData.append('is_featured', String(data.is_featured ?? false))

    const result = await createEbook(formData)
    setUploading(false)

    if (result.error) {
      setUploadError(result.error)
    } else {
      setUploadOpen(false)
      form.reset()
      setCoverFile(null)
      setPdfFile(null)
      router.refresh()
    }
  }

  const handleToggle = (id: string, current: boolean) => {
    startTransition(async () => {
      await toggleEbookActive(id, !current)
      router.refresh()
    })
  }

  const handleDelete = (id: string) => {
    if (!confirm('Delete this ebook? This cannot be undone.')) return
    startTransition(async () => {
      await deleteEbook(id)
      router.refresh()
    })
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Ebooks</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{initial.length} total</p>
        </div>
        <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="mr-1.5 h-4 w-4" />
              Upload New
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Upload New Ebook</DialogTitle>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
              <div className="space-y-1">
                <Label>Title *</Label>
                <Input
                  {...form.register('title', {
                    onChange: e => form.setValue('slug', slugify(e.target.value)),
                  })}
                />
                {form.formState.errors.title && <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>}
              </div>

              <div className="space-y-1">
                <Label>Slug *</Label>
                <Input {...form.register('slug')} />
                {form.formState.errors.slug && <p className="text-xs text-destructive">{form.formState.errors.slug.message}</p>}
              </div>

              <div className="space-y-1">
                <Label>Category *</Label>
                <Select onValueChange={v => form.setValue('category', v)}>
                  <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                {form.formState.errors.category && <p className="text-xs text-destructive">{form.formState.errors.category.message}</p>}
              </div>

              <div className="space-y-1">
                <Label>Price (INR) *</Label>
                <Input type="number" min="1" step="0.01" {...form.register('price')} />
                {form.formState.errors.price && <p className="text-xs text-destructive">{form.formState.errors.price.message}</p>}
              </div>

              <div className="space-y-1">
                <Label>Short Description (max 200 chars)</Label>
                <Input {...form.register('short_description')} />
              </div>

              <div className="space-y-1">
                <Label>Full Description *</Label>
                <Textarea rows={4} {...form.register('description')} />
                {form.formState.errors.description && <p className="text-xs text-destructive">{form.formState.errors.description.message}</p>}
              </div>

              <div className="space-y-1">
                <Label>Cover Image * (JPG/PNG/WebP, max 5MB)</Label>
                <Input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setCoverFile(e.target.files?.[0] ?? null)} />
              </div>

              <div className="space-y-1">
                <Label>PDF File * (max 100MB)</Label>
                <Input type="file" accept="application/pdf" onChange={e => setPdfFile(e.target.files?.[0] ?? null)} />
              </div>

              <div className="flex items-center gap-2">
                <Checkbox
                  id="is_featured"
                  onCheckedChange={v => form.setValue('is_featured', v === true)}
                />
                <Label htmlFor="is_featured" className="cursor-pointer">Mark as Featured</Label>
              </div>

              {uploadError && <p className="text-sm text-destructive">{uploadError}</p>}

              <Button type="submit" className="w-full" disabled={uploading}>
                {uploading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Uploading...</> : 'Upload Ebook'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative mb-5 max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search ebooks..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <div className="rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead>Title</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map(ebook => (
              <TableRow key={ebook.id} className="border-border">
                <TableCell className="font-medium max-w-[220px] truncate">{ebook.title}</TableCell>
                <TableCell>
                  <span className="text-xs text-muted-foreground capitalize">{ebook.category?.replace(/-/g, ' ')}</span>
                </TableCell>
                <TableCell className="font-semibold text-primary">₹{Number(ebook.price).toFixed(0)}</TableCell>
                <TableCell>
                  <Badge
                    variant={ebook.is_active ? 'default' : 'outline'}
                    className={ebook.is_active ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'text-muted-foreground'}
                  >
                    {ebook.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {new Date(ebook.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs"
                      onClick={() => handleToggle(ebook.id, ebook.is_active)}
                      disabled={isPending}
                    >
                      {ebook.is_active ? 'Deactivate' : 'Activate'}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => handleDelete(ebook.id)}
                      disabled={isPending}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-12">No ebooks found</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

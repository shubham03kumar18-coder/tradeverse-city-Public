'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { updateInquiryStatus, deleteInquiry } from '@/app/actions/ebooks'
import type { ContactInquiry } from '@/lib/types/supabase'
import { Search, Trash2, CheckCircle } from 'lucide-react'

interface AdminInquiriesClientProps {
  inquiries: ContactInquiry[]
}

const statusStyle: Record<string, string> = {
  new: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
  replied: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
}

export function AdminInquiriesClient({ inquiries: initial }: AdminInquiriesClientProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [search, setSearch] = useState('')

  const filtered = initial.filter(i =>
    i.name.toLowerCase().includes(search.toLowerCase()) ||
    i.email.toLowerCase().includes(search.toLowerCase()),
  )

  const newCount = initial.filter(i => i.status === 'new').length

  const handleMarkReplied = (id: string) => {
    startTransition(async () => {
      await updateInquiryStatus(id, 'replied')
      router.refresh()
    })
  }

  const handleDelete = (id: string) => {
    if (!confirm('Delete this inquiry?')) return
    startTransition(async () => {
      await deleteInquiry(id)
      router.refresh()
    })
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Contact Inquiries</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          {initial.length} total &mdash; <span className="text-yellow-400">{newCount} new</span>
        </p>
      </div>

      <div className="relative mb-5 max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search by name or email..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <div className="rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Message</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map(inquiry => (
              <TableRow key={inquiry.id} className="border-border">
                <TableCell className="font-medium">{inquiry.name}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{inquiry.email}</TableCell>
                <TableCell className="max-w-[250px]">
                  <p className="text-sm truncate" title={inquiry.message}>{inquiry.message}</p>
                  {inquiry.phone && <p className="text-xs text-muted-foreground mt-0.5">{inquiry.phone}</p>}
                </TableCell>
                <TableCell>
                  <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium capitalize ${statusStyle[inquiry.status] ?? ''}`}>
                    {inquiry.status}
                  </span>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {new Date(inquiry.created_at).toLocaleDateString('en-IN', {
                    day: 'numeric', month: 'short', year: 'numeric',
                  })}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    {inquiry.status === 'new' && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0 text-emerald-400 hover:text-emerald-400 hover:bg-emerald-500/10"
                        onClick={() => handleMarkReplied(inquiry.id)}
                        disabled={isPending}
                        title="Mark as Replied"
                      >
                        <CheckCircle className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => handleDelete(inquiry.id)}
                      disabled={isPending}
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-12">No inquiries found</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

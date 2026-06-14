'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { CheckCircle, Loader2, AlertCircle } from 'lucide-react'

export default function SetupPage() {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ schema?: string; buckets?: Record<string, string>; error?: string } | null>(null)

  const runSetup = async () => {
    setLoading(true)
    setResult(null)
    try {
      const res = await fetch('/api/setup', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_SETUP_TOKEN ?? ''}`,
        },
      })
      const json = await res.json()
      setResult(json)
    } catch (err) {
      setResult({ error: String(err) })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-card p-8 space-y-6">
        <div>
          <h1 className="text-xl font-bold">Database Setup</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Run this once after deployment to create tables, RLS policies, and storage buckets.
          </p>
        </div>

        <Button className="w-full" onClick={runSetup} disabled={loading}>
          {loading ? (
            <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Running migration...</>
          ) : (
            'Run Database Setup'
          )}
        </Button>

        {result && (
          <div className={`rounded-md border p-4 text-sm space-y-2 ${result.error || result.schema !== 'ok' ? 'border-destructive/30 bg-destructive/5' : 'border-emerald-500/30 bg-emerald-500/5'}`}>
            {result.error ? (
              <div className="flex items-start gap-2 text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{result.error}</span>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle className="h-4 w-4" />
                  <span>Schema: {result.schema}</span>
                </div>
                {result.buckets && Object.entries(result.buckets).map(([k, v]) => (
                  <div key={k} className="flex items-center gap-2 text-muted-foreground">
                    <CheckCircle className="h-4 w-4 text-emerald-400" />
                    <span>Bucket {k}: {v}</span>
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          This page uses your <code>SUPABASE_SERVICE_ROLE_KEY</code> to apply migrations.
          Delete or protect this route after initial setup.
        </p>
      </div>
    </div>
  )
}

import type { ReactNode } from 'react'
import Link from 'next/link'

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <Link href="/" className="mb-8 flex items-center gap-2">
        <span className="text-2xl font-bold tracking-tight text-foreground">
          Tradeverse <span className="text-[#C9A84C]">City</span>
        </span>
      </Link>
      <div className="w-full max-w-md">{children}</div>
    </div>
  )
}

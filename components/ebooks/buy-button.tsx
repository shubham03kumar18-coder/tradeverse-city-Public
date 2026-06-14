'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { createRazorpayOrder, verifyPaymentSignature } from '@/app/actions/payment'
import { Loader2 } from 'lucide-react'

interface BuyButtonProps {
  ebookId: string
  ebookSlug: string
  price: number
  isLoggedIn: boolean
  hasPurchased: boolean
  ebookTitle: string
  userName?: string
  userEmail?: string
  className?: string
}

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => { open(): void }
  }
}

export function BuyButton({
  ebookId,
  ebookSlug,
  price,
  isLoggedIn,
  hasPurchased,
  ebookTitle,
  userName,
  userEmail,
  className,
}: BuyButtonProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadRazorpay = useCallback((): Promise<boolean> => {
    return new Promise(resolve => {
      if (typeof window !== 'undefined' && window.Razorpay) {
        resolve(true)
        return
      }
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.onload = () => resolve(true)
      script.onerror = () => resolve(false)
      document.body.appendChild(script)
    })
  }, [])

  const handleBuy = async () => {
    if (!isLoggedIn) {
      router.push(`/auth/login?next=/catalog`)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const order = await createRazorpayOrder(ebookId)
      if ('error' in order && order.error) {
        setError(order.error as string)
        setLoading(false)
        return
      }

      const loaded = await loadRazorpay()
      if (!loaded) {
        setError('Failed to load payment gateway. Please try again.')
        setLoading(false)
        return
      }

      const options = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'Tradeverse City',
        description: ebookTitle,
        order_id: order.orderId,
        prefill: { name: userName ?? '', email: userEmail ?? '' },
        theme: { color: '#C9A84C' },
        handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          const result = await verifyPaymentSignature({
            orderId: response.razorpay_order_id,
            paymentId: response.razorpay_payment_id,
            signature: response.razorpay_signature,
            ebookId,
          })
          if (result.error) {
            setError(result.error)
          } else {
            router.push('/dashboard/my-library?payment=success')
            router.refresh()
          }
          setLoading(false)
        },
        modal: {
          ondismiss: () => setLoading(false),
        },
      }

      const rzp = new window.Razorpay(options)
      rzp.open()
    } catch (err) {
      setError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  if (hasPurchased) {
    return (
      <Button
        className={className}
        onClick={() => router.push(`/ebook/${ebookSlug}/read`)}
        variant="outline"
      >
        Read Now
      </Button>
    )
  }

  return (
    <div className="flex flex-col gap-1">
      <Button
        className={className}
        onClick={handleBuy}
        disabled={loading}
      >
        {loading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Processing...
          </>
        ) : isLoggedIn ? (
          `Buy Now ₹${Number(price).toFixed(0)}`
        ) : (
          'Sign In to Buy'
        )}
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}

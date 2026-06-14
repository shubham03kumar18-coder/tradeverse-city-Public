import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { AlertCircle } from 'lucide-react'

export default function AuthErrorPage() {
  return (
    <Card>
      <CardHeader className="text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-destructive mb-2" />
        <CardTitle>Authentication Error</CardTitle>
      </CardHeader>
      <CardContent className="text-center space-y-4">
        <p className="text-sm text-muted-foreground">
          Something went wrong with the authentication process. The link may have expired.
        </p>
        <div className="flex flex-col gap-2">
          <Button asChild>
            <Link href="/auth/login">Back to sign in</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/auth/forgot-password">Resend reset email</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

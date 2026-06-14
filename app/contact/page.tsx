import { Navbar } from '@/components/layout/navbar'
import { ContactForm } from '@/components/contact-form'

export const metadata = {
  title: 'Contact — Tradeverse City',
  description: 'Get in touch with the Tradeverse City team.',
}

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 sm:px-6 py-16">
        <div className="mb-10">
          <h1 className="text-3xl font-bold">Get in Touch</h1>
          <p className="text-muted-foreground mt-2">
            Have a question about our ebooks or need support? We&apos;d love to hear from you.
          </p>
        </div>
        <ContactForm />
      </main>
    </div>
  )
}

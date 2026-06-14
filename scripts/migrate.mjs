// Run this script once to set up the Tradeverse City database schema
// Usage: node scripts/migrate.mjs
import { readFileSync } from 'fs'
import { createClient } from '@supabase/supabase-js'
import pg from 'pg'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { config } from 'dotenv'

const __dirname = dirname(fileURLToPath(import.meta.url))
config({ path: join(__dirname, '../.env.development.local') })

const { Client } = pg

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name VARCHAR NOT NULL DEFAULT '',
  email VARCHAR UNIQUE NOT NULL,
  avatar_url VARCHAR,
  is_admin BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DO $outer$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'profiles' AND policyname = 'profiles_select_own') THEN
    CREATE POLICY "profiles_select_own" ON public.profiles
      FOR SELECT USING (auth.uid() = user_id OR (SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()) = TRUE);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'profiles' AND policyname = 'profiles_update_own') THEN
    CREATE POLICY "profiles_update_own" ON public.profiles
      FOR UPDATE USING (auth.uid() = user_id OR (SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()) = TRUE);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'profiles' AND policyname = 'profiles_insert_own') THEN
    CREATE POLICY "profiles_insert_own" ON public.profiles
      FOR INSERT WITH CHECK (auth.uid() = user_id);
  END IF;
END $outer$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''), NEW.email)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE IF NOT EXISTS public.ebooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR NOT NULL,
  slug VARCHAR UNIQUE NOT NULL,
  description TEXT NOT NULL,
  short_description VARCHAR(200),
  cover_image_path VARCHAR NOT NULL,
  category VARCHAR NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  pdf_path VARCHAR NOT NULL,
  total_pages INTEGER,
  is_active BOOLEAN DEFAULT TRUE,
  is_featured BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID NOT NULL REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS idx_ebooks_category ON public.ebooks(category);
CREATE INDEX IF NOT EXISTS idx_ebooks_slug ON public.ebooks(slug);
CREATE INDEX IF NOT EXISTS idx_ebooks_is_active ON public.ebooks(is_active);

ALTER TABLE public.ebooks ENABLE ROW LEVEL SECURITY;

DO $outer$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'ebooks' AND policyname = 'ebooks_select_active') THEN
    CREATE POLICY "ebooks_select_active" ON public.ebooks
      FOR SELECT USING (is_active = TRUE OR (SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()) = TRUE);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'ebooks' AND policyname = 'ebooks_admin_insert') THEN
    CREATE POLICY "ebooks_admin_insert" ON public.ebooks
      FOR INSERT WITH CHECK ((SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()) = TRUE);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'ebooks' AND policyname = 'ebooks_admin_update') THEN
    CREATE POLICY "ebooks_admin_update" ON public.ebooks
      FOR UPDATE USING ((SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()) = TRUE);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'ebooks' AND policyname = 'ebooks_admin_delete') THEN
    CREATE POLICY "ebooks_admin_delete" ON public.ebooks
      FOR DELETE USING ((SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()) = TRUE);
  END IF;
END $outer$;

CREATE TABLE IF NOT EXISTS public.purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  ebook_id UUID NOT NULL REFERENCES public.ebooks(id) ON DELETE CASCADE,
  order_id VARCHAR NOT NULL,
  payment_id VARCHAR NOT NULL DEFAULT '',
  amount DECIMAL(10,2) NOT NULL,
  payment_status VARCHAR NOT NULL DEFAULT 'pending',
  purchased_at TIMESTAMPTZ DEFAULT NOW(),
  accessed_at TIMESTAMPTZ,
  UNIQUE(user_id, ebook_id)
);

CREATE INDEX IF NOT EXISTS idx_purchases_user_id ON public.purchases(user_id);
CREATE INDEX IF NOT EXISTS idx_purchases_ebook_id ON public.purchases(ebook_id);
CREATE INDEX IF NOT EXISTS idx_purchases_payment_status ON public.purchases(payment_status);

ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;

DO $outer$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'purchases' AND policyname = 'purchases_select_own') THEN
    CREATE POLICY "purchases_select_own" ON public.purchases
      FOR SELECT USING (
        EXISTS(SELECT 1 FROM public.profiles p WHERE p.id = purchases.user_id AND p.user_id = auth.uid())
        OR (SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()) = TRUE
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'purchases' AND policyname = 'purchases_insert_own') THEN
    CREATE POLICY "purchases_insert_own" ON public.purchases
      FOR INSERT WITH CHECK (
        EXISTS(SELECT 1 FROM public.profiles p WHERE p.id = purchases.user_id AND p.user_id = auth.uid())
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'purchases' AND policyname = 'purchases_update_own') THEN
    CREATE POLICY "purchases_update_own" ON public.purchases
      FOR UPDATE USING (
        EXISTS(SELECT 1 FROM public.profiles p WHERE p.id = purchases.user_id AND p.user_id = auth.uid())
        OR (SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()) = TRUE
      );
  END IF;
END $outer$;

CREATE TABLE IF NOT EXISTS public.contact_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR NOT NULL,
  email VARCHAR NOT NULL,
  phone VARCHAR,
  message TEXT NOT NULL,
  status VARCHAR DEFAULT 'new',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inquiries_email ON public.contact_inquiries(email);
CREATE INDEX IF NOT EXISTS idx_inquiries_status ON public.contact_inquiries(status);

ALTER TABLE public.contact_inquiries ENABLE ROW LEVEL SECURITY;

DO $outer$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'contact_inquiries' AND policyname = 'inquiries_admin_select') THEN
    CREATE POLICY "inquiries_admin_select" ON public.contact_inquiries
      FOR SELECT USING ((SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()) = TRUE);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'contact_inquiries' AND policyname = 'inquiries_public_insert') THEN
    CREATE POLICY "inquiries_public_insert" ON public.contact_inquiries FOR INSERT WITH CHECK (TRUE);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'contact_inquiries' AND policyname = 'inquiries_admin_update') THEN
    CREATE POLICY "inquiries_admin_update" ON public.contact_inquiries
      FOR UPDATE USING ((SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()) = TRUE);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'contact_inquiries' AND policyname = 'inquiries_admin_delete') THEN
    CREATE POLICY "inquiries_admin_delete" ON public.contact_inquiries
      FOR DELETE USING ((SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()) = TRUE);
  END IF;
END $outer$;
`

async function main() {
  const dbUrl = process.env.POSTGRES_URL_NON_POOLING
  if (!dbUrl) {
    console.error('Missing POSTGRES_URL_NON_POOLING')
    process.exit(1)
  }

  // NODE_TLS_REJECT_UNAUTHORIZED=0 disables cert chain check for Supabase's self-signed cert
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
  const client = new Client({ connectionString: dbUrl, ssl: true })

  try {
    await client.connect()
    console.log('Connected to database, running schema migration...')
    await client.query(SCHEMA_SQL)
    console.log('Schema migration complete.')
    await client.end()
  } catch (err) {
    console.error('Schema migration error:', err)
    try { await client.end() } catch {}
    process.exit(1)
  }

  // Create storage buckets
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )

  for (const [name, opts] of [
    ['ebook-covers', { public: true, fileSizeLimit: 5 * 1024 * 1024, allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'] }],
    ['ebook-pdfs', { public: false, fileSizeLimit: 100 * 1024 * 1024, allowedMimeTypes: ['application/pdf'] }],
  ]) {
    const { error } = await supabase.storage.createBucket(name, opts)
    if (error && !error.message.includes('already exists') && error.status !== 409) {
      console.error(`Bucket ${name} error:`, error.message)
    } else {
      console.log(`Bucket ${name}: ${error ? 'already exists' : 'created'}`)
    }
  }

  console.log('Setup complete!')
}

main()

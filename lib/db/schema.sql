-- ============================================================
-- Tradeverse City Database Setup
-- Run this in the Supabase SQL editor
-- ============================================================

-- PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name VARCHAR NOT NULL,
  email VARCHAR UNIQUE NOT NULL,
  avatar_url VARCHAR,
  is_admin BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = user_id OR (SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()) = TRUE);

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = user_id OR (SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()) = TRUE);

CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    NEW.email
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- EBOOKS TABLE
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
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID NOT NULL REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS idx_ebooks_category ON public.ebooks(category);
CREATE INDEX IF NOT EXISTS idx_ebooks_slug ON public.ebooks(slug);
CREATE INDEX IF NOT EXISTS idx_ebooks_is_active ON public.ebooks(is_active);

ALTER TABLE public.ebooks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ebooks_select_active" ON public.ebooks
  FOR SELECT USING (
    is_active = TRUE
    OR (SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()) = TRUE
  );

CREATE POLICY "ebooks_admin_insert" ON public.ebooks
  FOR INSERT WITH CHECK ((SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()) = TRUE);

CREATE POLICY "ebooks_admin_update" ON public.ebooks
  FOR UPDATE USING ((SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()) = TRUE);

CREATE POLICY "ebooks_admin_delete" ON public.ebooks
  FOR DELETE USING ((SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()) = TRUE);

-- PURCHASES TABLE
CREATE TABLE IF NOT EXISTS public.purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  ebook_id UUID NOT NULL REFERENCES public.ebooks(id) ON DELETE CASCADE,
  order_id VARCHAR NOT NULL,
  payment_id VARCHAR NOT NULL DEFAULT '',
  amount DECIMAL(10,2) NOT NULL,
  payment_status VARCHAR NOT NULL DEFAULT 'pending',
  purchased_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  accessed_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(user_id, ebook_id)
);

CREATE INDEX IF NOT EXISTS idx_purchases_user_id ON public.purchases(user_id);
CREATE INDEX IF NOT EXISTS idx_purchases_ebook_id ON public.purchases(ebook_id);
CREATE INDEX IF NOT EXISTS idx_purchases_payment_status ON public.purchases(payment_status);

ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "purchases_select_own" ON public.purchases
  FOR SELECT USING (
    (SELECT user_id FROM public.profiles WHERE id = user_id) = auth.uid()
    OR (SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()) = TRUE
  );

-- CONTACT INQUIRIES TABLE
CREATE TABLE IF NOT EXISTS public.contact_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR NOT NULL,
  email VARCHAR NOT NULL,
  phone VARCHAR,
  message TEXT NOT NULL,
  status VARCHAR DEFAULT 'new',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inquiries_email ON public.contact_inquiries(email);
CREATE INDEX IF NOT EXISTS idx_inquiries_status ON public.contact_inquiries(status);

ALTER TABLE public.contact_inquiries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "inquiries_admin_select" ON public.contact_inquiries
  FOR SELECT USING ((SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()) = TRUE);

CREATE POLICY "inquiries_public_insert" ON public.contact_inquiries
  FOR INSERT WITH CHECK (TRUE);

CREATE POLICY "inquiries_admin_update" ON public.contact_inquiries
  FOR UPDATE USING ((SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()) = TRUE);

CREATE POLICY "inquiries_admin_delete" ON public.contact_inquiries
  FOR DELETE USING ((SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()) = TRUE);

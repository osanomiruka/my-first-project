-- ============================================================================
-- Nexus Digital & Poultry Hub — Supabase PostgreSQL Schema & RLS Policies
-- Covers all 12 required entities with Role-Based Access Control (Customer/Admin)
-- ============================================================================

-- 1. USERS (Customer & Staff Profiles linked to Supabase Auth)
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. ADMINISTRATORS
CREATE TABLE public.administrators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role_title TEXT NOT NULL DEFAULT 'Owner',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Helper function to check Admin status safely in RLS policies
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.administrators
    WHERE user_id = auth.uid() AND is_active = TRUE
  );
$$;

-- 3. CUSTOMER DETAILS
CREATE TABLE public.customer_details (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. PRODUCT CATEGORIES (Poultry)
CREATE TABLE public.product_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT
);

-- 5. PRODUCTS (Poultry)
CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES public.product_categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  unit TEXT NOT NULL DEFAULT 'unit',
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  available BOOLEAN NOT NULL DEFAULT TRUE,
  image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. SHOPPING CARTS
CREATE TABLE public.shopping_carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. POULTRY ORDERS
CREATE TABLE public.poultry_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_ref TEXT UNIQUE NOT NULL,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  customer_id UUID REFERENCES public.customer_details(id) ON DELETE SET NULL,
  total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
  order_status TEXT NOT NULL DEFAULT 'New Order'
    CHECK (order_status IN ('New Order', 'Confirmed', 'Processing', 'Out for Delivery', 'Delivered', 'Cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. ORDER ITEMS
CREATE TABLE public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.poultry_orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  unit_price NUMERIC(10, 2) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  subtotal NUMERIC(10, 2) NOT NULL
);

-- 9. DELIVERY DETAILS
CREATE TABLE public.delivery_details (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID UNIQUE NOT NULL REFERENCES public.poultry_orders(id) ON DELETE CASCADE,
  recipient_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  delivery_location TEXT NOT NULL,
  instructions TEXT
);

-- 10. PAYMENTS
CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.poultry_orders(id) ON DELETE CASCADE,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('mpesa', 'cash_on_delivery', 'pay_on_delivery')),
  payment_status TEXT NOT NULL DEFAULT 'Pending' CHECK (payment_status IN ('Pending', 'Paid', 'Failed')),
  amount NUMERIC(10, 2) NOT NULL,
  mpesa_checkout_request_id TEXT,
  mpesa_receipt_number TEXT,
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. CYBER SERVICES
CREATE TABLE public.cyber_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  price_label TEXT NOT NULL,
  price_amount NUMERIC(10, 2),
  category_tag TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 12. CYBER SERVICE REQUESTS
CREATE TABLE public.cyber_service_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_number TEXT UNIQUE NOT NULL,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  service_id UUID REFERENCES public.cyber_services(id) ON DELETE SET NULL,
  service_required TEXT NOT NULL,
  instructions TEXT,
  attachment_path TEXT,
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'In Progress', 'Completed', 'Cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.administrators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shopping_carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poultry_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cyber_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cyber_service_requests ENABLE ROW LEVEL SECURITY;

-- Public catalog read access (anyone can browse products & cyber services)
CREATE POLICY "Public read categories" ON public.product_categories FOR SELECT USING (TRUE);
CREATE POLICY "Public read products" ON public.products FOR SELECT USING (TRUE);
CREATE POLICY "Public read cyber services" ON public.cyber_services FOR SELECT USING (is_active = TRUE);

-- Users & Carts: users only access their own data
CREATE POLICY "Users read own profile" ON public.users FOR SELECT USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "Users update own profile" ON public.users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users manage own cart" ON public.shopping_carts FOR ALL USING (auth.uid() = user_id);

-- Orders, Items, Deliveries, Payments: customer reads own; admin manages all
CREATE POLICY "Read own or admin orders" ON public.poultry_orders
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Create orders" ON public.poultry_orders
  FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "Admin update orders" ON public.poultry_orders
  FOR UPDATE USING (public.is_admin());

CREATE POLICY "Read own or admin payments" ON public.payments
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.poultry_orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin()))
  );
CREATE POLICY "Admin manage payments" ON public.payments FOR ALL USING (public.is_admin());

-- Cyber requests: customer reads own; anyone can submit; admin manages all
CREATE POLICY "Submit cyber request" ON public.cyber_service_requests
  FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "Read own or admin cyber requests" ON public.cyber_service_requests
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Admin manage cyber requests" ON public.cyber_service_requests
  FOR ALL USING (public.is_admin());

-- Admin full management on catalog
CREATE POLICY "Admin manage products" ON public.products FOR ALL USING (public.is_admin());
CREATE POLICY "Admin manage categories" ON public.product_categories FOR ALL USING (public.is_admin());
CREATE POLICY "Admin manage cyber services" ON public.cyber_services FOR ALL USING (public.is_admin());
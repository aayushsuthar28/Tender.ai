-- Create enums for role and status types
CREATE TYPE public.user_role AS ENUM ('institution', 'vendor', 'admin');
CREATE TYPE public.org_type AS ENUM ('hospital', 'college', 'corporate', 'builder', 'vendor', 'other');
CREATE TYPE public.rfq_status AS ENUM ('draft', 'submitted', 'in_review', 'closed');
CREATE TYPE public.vendor_app_status AS ENUM ('new', 'in_review', 'approved', 'rejected');
CREATE TYPE public.subscription_status AS ENUM ('active', 'inactive', 'cancelled');
CREATE TYPE public.payment_status AS ENUM ('created', 'paid', 'failed');
CREATE TYPE public.plan_for_type AS ENUM ('institution', 'vendor');

-- Organisations table
CREATE TABLE public.organisations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type org_type NOT NULL DEFAULT 'other',
  city TEXT,
  country TEXT DEFAULT 'India',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Profiles table (linked to auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT,
  email TEXT,
  phone TEXT,
  role user_role DEFAULT 'institution',
  organisation_id UUID REFERENCES public.organisations(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id)
);

-- RFQs table
CREATE TABLE public.rfqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID REFERENCES public.organisations(id) ON DELETE SET NULL,
  contact_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  contact_phone TEXT,
  category TEXT,
  title TEXT NOT NULL,
  description TEXT,
  budget_range TEXT,
  status rfq_status DEFAULT 'submitted',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Vendor applications table
CREATE TABLE public.vendor_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  category_focus TEXT,
  city TEXT,
  message TEXT,
  status vendor_app_status DEFAULT 'new',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Contact requests / Leads table
CREATE TABLE public.contact_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  organisation_name TEXT,
  organisation_type TEXT,
  city TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  need_type TEXT,
  message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Subscription plans table (static/seeded)
CREATE TABLE public.subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  for_type plan_for_type NOT NULL,
  price_monthly INTEGER NOT NULL,
  description TEXT,
  features JSONB
);

-- Subscriptions table
CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID REFERENCES public.organisations(id) ON DELETE CASCADE,
  plan_id UUID REFERENCES public.subscription_plans(id) ON DELETE SET NULL,
  status subscription_status DEFAULT 'inactive',
  started_at TIMESTAMP WITH TIME ZONE,
  ends_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Payment intents table (for mock Razorpay)
CREATE TABLE public.payment_intents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID REFERENCES public.organisations(id) ON DELETE SET NULL,
  subscription_id UUID REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  amount INTEGER NOT NULL,
  currency TEXT DEFAULT 'INR',
  provider TEXT DEFAULT 'razorpay_mock',
  provider_order_id TEXT,
  status payment_status DEFAULT 'created',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.organisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rfqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_intents ENABLE ROW LEVEL SECURITY;

-- Public read access to subscription plans (for pricing page)
CREATE POLICY "Anyone can view subscription plans" ON public.subscription_plans
  FOR SELECT USING (true);

-- Public insert for contact requests (anonymous submissions)
CREATE POLICY "Anyone can submit contact requests" ON public.contact_requests
  FOR INSERT WITH CHECK (true);

-- Public insert for vendor applications (anonymous submissions)
CREATE POLICY "Anyone can submit vendor applications" ON public.vendor_applications
  FOR INSERT WITH CHECK (true);

-- Public insert for RFQs (anonymous submissions for MVP)
CREATE POLICY "Anyone can submit RFQs" ON public.rfqs
  FOR INSERT WITH CHECK (true);

-- Public insert for organisations (needed for form submissions)
CREATE POLICY "Anyone can create organisations" ON public.organisations
  FOR INSERT WITH CHECK (true);

-- Public read for organisations (for lookups)
CREATE POLICY "Anyone can read organisations" ON public.organisations
  FOR SELECT USING (true);

-- Public insert for payment intents (for checkout flow)
CREATE POLICY "Anyone can create payment intents" ON public.payment_intents
  FOR INSERT WITH CHECK (true);

-- Public update for payment intents (for mock success/fail)
CREATE POLICY "Anyone can update payment intents" ON public.payment_intents
  FOR UPDATE USING (true);

-- Public select for payment intents (to check status)
CREATE POLICY "Anyone can view payment intents" ON public.payment_intents
  FOR SELECT USING (true);

-- Public insert for subscriptions
CREATE POLICY "Anyone can create subscriptions" ON public.subscriptions
  FOR INSERT WITH CHECK (true);

-- Public update for subscriptions (for activation)
CREATE POLICY "Anyone can update subscriptions" ON public.subscriptions
  FOR UPDATE USING (true);

-- Public select for subscriptions
CREATE POLICY "Anyone can view subscriptions" ON public.subscriptions
  FOR SELECT USING (true);

-- Seed subscription plans
INSERT INTO public.subscription_plans (name, for_type, price_monthly, description, features) VALUES
  ('Free', 'institution', 0, 'Get started with basic RFQ posting', '["Up to 3 RFQs per month", "Basic vendor matching", "Email support"]'),
  ('Premium', 'institution', 9999, 'Unlimited RFQs with advanced features', '["Unlimited RFQs", "Priority vendor matching", "Dedicated support", "Advanced reporting", "API access"]'),
  ('Basic', 'vendor', 2999, 'Access to institutional RFQs', '["Up to 10 RFQ responses/month", "Basic profile listing", "Email notifications"]'),
  ('Pro', 'vendor', 7999, 'Enhanced visibility and more responses', '["Up to 50 RFQ responses/month", "Featured profile listing", "Priority notifications", "Analytics dashboard"]'),
  ('Enterprise', 'vendor', 14999, 'Unlimited access for large vendors', '["Unlimited RFQ responses", "Premium profile placement", "Dedicated account manager", "Custom integrations", "API access"]');

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for payment_intents updated_at
CREATE TRIGGER update_payment_intents_updated_at
  BEFORE UPDATE ON public.payment_intents
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
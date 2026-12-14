DROP POLICY IF EXISTS "Anyone can view payment intents" ON public.payment_intents;
DROP POLICY IF EXISTS "Anyone can update payment intents" ON public.payment_intents;
DROP POLICY IF EXISTS "Anyone can create payment intents" ON public.payment_intents;
DROP POLICY IF EXISTS "Anyone can read organisations" ON public.organisations;
DROP POLICY IF EXISTS "Anyone can create organisations" ON public.organisations;
DROP POLICY IF EXISTS "Anyone can submit RFQs" ON public.rfqs;
DROP POLICY IF EXISTS "Anyone can submit vendor applications" ON public.vendor_applications;
DROP POLICY IF EXISTS "Anyone can submit contact requests" ON public.contact_requests;
DROP POLICY IF EXISTS "Anyone can view subscription plans" ON public.subscription_plans;
DROP POLICY IF EXISTS "Anyone can view subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Anyone can update subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Anyone can create subscriptions" ON public.subscriptions;

REVOKE ALL PRIVILEGES ON TABLE public.contact_requests, public.organisations, public.payment_intents, public.rfqs, public.subscription_plans, public.subscriptions, public.vendor_applications FROM PUBLIC, anon, authenticated;
GRANT ALL PRIVILEGES ON TABLE public.contact_requests, public.organisations, public.payment_intents, public.rfqs, public.subscription_plans, public.subscriptions, public.vendor_applications TO service_role;
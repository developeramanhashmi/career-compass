-- JobsScope Phase 21: Online payments (Cashfree) + Admin > Orders
-- Run once in Supabase > SQL Editor. Safe to run again. Deletes nothing.
--
-- Adds one table: public.payment_orders
--   * Rows are written ONLY by the Edge Function "cashfree-payments"
--     (it uses the service role key, which skips these rules).
--   * Visitors cannot read or write it at all (buyer phone/email stay private).
--   * Admins can read every order and update only the fulfilment fields
--     (fulfillment, admin_note) from Admin > Orders.
--   * Payment status is never trusted from the browser: the function asks
--     Cashfree directly before marking an order paid.

CREATE TABLE IF NOT EXISTS public.payment_orders (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id        text NOT NULL UNIQUE,
  environment     text NOT NULL DEFAULT 'sandbox' CHECK (environment IN ('sandbox', 'production')),
  plan_id         text NOT NULL,
  plan_name       text NOT NULL,
  amount          numeric(10, 2) NOT NULL CHECK (amount > 0),
  currency        text NOT NULL DEFAULT 'INR',
  customer_name   text NOT NULL,
  customer_email  text NOT NULL,
  customer_phone  text NOT NULL,
  company_name    text NOT NULL DEFAULT '',
  job_link        text NOT NULL DEFAULT '',
  details         text NOT NULL DEFAULT '',
  status          text NOT NULL DEFAULT 'created'
                  CHECK (status IN ('created', 'active', 'paid', 'failed', 'expired', 'cancelled')),
  cf_order_id     text,
  cf_payment_id   text,
  payment_method  text,
  paid_at         timestamptz,
  fulfillment     text NOT NULL DEFAULT 'new'
                  CHECK (fulfillment IN ('new', 'in_progress', 'done', 'refunded')),
  admin_note      text NOT NULL DEFAULT '',
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS payment_orders_created_idx ON public.payment_orders (created_at DESC);
CREATE INDEX IF NOT EXISTS payment_orders_phone_idx   ON public.payment_orders (customer_phone, created_at DESC);

ALTER TABLE public.payment_orders ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.payment_orders FROM anon;
REVOKE ALL ON public.payment_orders FROM authenticated;
GRANT SELECT ON public.payment_orders TO authenticated;
GRANT UPDATE (fulfillment, admin_note, updated_at) ON public.payment_orders TO authenticated;

DROP POLICY IF EXISTS "payment_orders admin read"   ON public.payment_orders;
DROP POLICY IF EXISTS "payment_orders admin update" ON public.payment_orders;

CREATE POLICY "payment_orders admin read" ON public.payment_orders
  FOR SELECT TO authenticated USING (public.is_admin());

CREATE POLICY "payment_orders admin update" ON public.payment_orders
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Check: should return 0 right after running (no orders yet).
SELECT count(*) AS orders FROM public.payment_orders;

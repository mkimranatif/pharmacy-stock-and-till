-- Complete remaining security fixes (drug_interactions already fixed in previous migration)

-- 6. credit_transactions table - Fix remaining policies
DROP POLICY IF EXISTS "Authenticated users can view credit transactions" ON public.credit_transactions;
DROP POLICY IF EXISTS "Authenticated users can create credit transactions" ON public.credit_transactions;
DROP POLICY IF EXISTS "Authenticated users can update credit transactions" ON public.credit_transactions;

CREATE POLICY "Users view own credit transactions or admins view all"
ON public.credit_transactions FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Authenticated users can create credit transactions"
ON public.credit_transactions FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own credit transactions"
ON public.credit_transactions FOR UPDATE
TO authenticated
USING (user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

-- 7. online_orders table
DROP POLICY IF EXISTS "Authenticated users can view online orders" ON public.online_orders;
DROP POLICY IF EXISTS "Authenticated users can manage online orders" ON public.online_orders;

CREATE POLICY "Users view own orders or admins view all"
ON public.online_orders FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Authenticated users can create online orders"
ON public.online_orders FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own orders"
ON public.online_orders FOR UPDATE
TO authenticated
USING (user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete online orders"
ON public.online_orders FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- 8. online_order_items table
DROP POLICY IF EXISTS "Authenticated users can view online order items" ON public.online_order_items;
DROP POLICY IF EXISTS "Authenticated users can manage online order items" ON public.online_order_items;

CREATE POLICY "Users view items from own orders or admins view all"
ON public.online_order_items FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.online_orders
    WHERE online_orders.id = online_order_items.order_id
    AND (online_orders.user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role))
  )
);

CREATE POLICY "Users create items for own orders"
ON public.online_order_items FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.online_orders
    WHERE online_orders.id = online_order_items.order_id
    AND online_orders.user_id = auth.uid()
  ) OR has_role(auth.uid(), 'admin'::app_role)
);
-- Fix policies to target authenticated role instead of public

-- 1. vendors table
DROP POLICY IF EXISTS "Authenticated users can view vendors" ON public.vendors;
DROP POLICY IF EXISTS "Admins can manage vendors" ON public.vendors;

CREATE POLICY "Only authenticated can view vendors"
ON public.vendors FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Only admins can manage vendors"
ON public.vendors FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- 2. manufacturers table
DROP POLICY IF EXISTS "Authenticated users can view manufacturers" ON public.manufacturers;
DROP POLICY IF EXISTS "Admins can manage manufacturers" ON public.manufacturers;

CREATE POLICY "Only authenticated can view manufacturers"
ON public.manufacturers FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Only admins can manage manufacturers"
ON public.manufacturers FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- 3. customers table
DROP POLICY IF EXISTS "Authenticated users can view customers" ON public.customers;
DROP POLICY IF EXISTS "Admins can manage customers" ON public.customers;

CREATE POLICY "Only authenticated can view customers"
ON public.customers FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Only authenticated can create customers"
ON public.customers FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Only authenticated can update customers"
ON public.customers FOR UPDATE
TO authenticated
USING (true);

CREATE POLICY "Only admins can delete customers"
ON public.customers FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- 4. expenses table
DROP POLICY IF EXISTS "Authenticated users can view expenses" ON public.expenses;
DROP POLICY IF EXISTS "Admins can manage expenses" ON public.expenses;

CREATE POLICY "Only authenticated view expenses"
ON public.expenses FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Only authenticated create expenses"
ON public.expenses FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Only authenticated update expenses"
ON public.expenses FOR UPDATE
TO authenticated
USING (user_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Only admins delete expenses"
ON public.expenses FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- 5. drug_interactions table
DROP POLICY IF EXISTS "Authenticated users can view drug interactions" ON public.drug_interactions;
DROP POLICY IF EXISTS "Admins can manage drug interactions" ON public.drug_interactions;

CREATE POLICY "Only authenticated can view drug interactions"
ON public.drug_interactions FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Only admins can manage drug interactions"
ON public.drug_interactions FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
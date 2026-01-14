-- Restrict vendors and manufacturers to admin-only access

-- 1. Vendors - Drop existing SELECT policy and restrict to admins
DROP POLICY IF EXISTS "Only authenticated can view vendors" ON public.vendors;

CREATE POLICY "Only admins can view vendors"
ON public.vendors FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- 2. Manufacturers - Drop existing SELECT policy and restrict to admins
DROP POLICY IF EXISTS "Only authenticated can view manufacturers" ON public.manufacturers;

CREATE POLICY "Only admins can view manufacturers"
ON public.manufacturers FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));
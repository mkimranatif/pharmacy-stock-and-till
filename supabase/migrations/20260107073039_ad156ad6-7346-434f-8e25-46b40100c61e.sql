-- FIX 1: Create atomic sale processing function to prevent race conditions
CREATE OR REPLACE FUNCTION public.process_sale(
  p_user_id UUID,
  p_items JSONB,
  p_total_amount NUMERIC
)
RETURNS UUID AS $$
DECLARE
  v_sale_id UUID;
  v_item JSONB;
  v_current_qty INTEGER;
  v_medicine_id UUID;
  v_item_quantity INTEGER;
BEGIN
  -- Create sale record
  INSERT INTO public.sales (user_id, total_amount)
  VALUES (p_user_id, p_total_amount)
  RETURNING id INTO v_sale_id;

  -- Process each item with row locking
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_medicine_id := (v_item->>'medicine_id')::UUID;
    v_item_quantity := (v_item->>'quantity')::INTEGER;

    -- Lock row and check quantity atomically
    SELECT quantity INTO v_current_qty
    FROM public.medicines
    WHERE id = v_medicine_id
    FOR UPDATE;

    IF v_current_qty IS NULL THEN
      RAISE EXCEPTION 'Medicine not found: %', v_item->>'medicine_name';
    END IF;

    IF v_current_qty < v_item_quantity THEN
      RAISE EXCEPTION 'Insufficient stock for %: requested %, available %', 
        v_item->>'medicine_name', v_item_quantity, v_current_qty;
    END IF;

    -- Atomic decrement
    UPDATE public.medicines
    SET quantity = quantity - v_item_quantity,
        updated_at = now()
    WHERE id = v_medicine_id;

    -- Insert sale item
    INSERT INTO public.sale_items (
      sale_id, medicine_id, medicine_name, quantity, unit_price, subtotal
    ) VALUES (
      v_sale_id,
      v_medicine_id,
      (v_item->>'medicine_name')::TEXT,
      v_item_quantity,
      (v_item->>'unit_price')::NUMERIC,
      (v_item->>'subtotal')::NUMERIC
    );
  END LOOP;

  RETURN v_sale_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- FIX 2: Restrict SMS settings to admin-only (fixes secrets exposure)
DROP POLICY IF EXISTS "Authenticated users can view SMS settings" ON public.sms_settings;
DROP POLICY IF EXISTS "Authenticated users can insert SMS settings" ON public.sms_settings;
DROP POLICY IF EXISTS "Authenticated users can update SMS settings" ON public.sms_settings;

CREATE POLICY "Only admins can view SMS settings"
ON public.sms_settings FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Only admins can insert SMS settings"
ON public.sms_settings FOR INSERT
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Only admins can update SMS settings"
ON public.sms_settings FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'));

-- FIX 3: Restrict online orders UPDATE to admin-only (fixes authorization bypass)
DROP POLICY IF EXISTS "Authenticated users can update online orders" ON public.online_orders;

CREATE POLICY "Only admins can update online orders"
ON public.online_orders FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'));
-- Add discount columns to sales table
ALTER TABLE public.sales 
ADD COLUMN IF NOT EXISTS discount_amount numeric DEFAULT 0,
ADD COLUMN IF NOT EXISTS discount_type text DEFAULT NULL,
ADD COLUMN IF NOT EXISTS subtotal numeric DEFAULT 0;

-- Update process_sale function to handle discounts
CREATE OR REPLACE FUNCTION public.process_sale(
  p_user_id uuid, 
  p_items jsonb, 
  p_total_amount numeric, 
  p_payment_method text DEFAULT 'cash'::text, 
  p_amount_paid numeric DEFAULT NULL::numeric, 
  p_is_credit_sale boolean DEFAULT false, 
  p_customer_id uuid DEFAULT NULL::uuid, 
  p_notes text DEFAULT NULL::text,
  p_discount_amount numeric DEFAULT 0,
  p_discount_type text DEFAULT NULL
)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_sale_id UUID;
  v_item JSONB;
  v_current_qty INTEGER;
  v_current_price NUMERIC;
  v_medicine_id UUID;
  v_item_quantity INTEGER;
  v_change_given NUMERIC;
  v_calculated_subtotal NUMERIC := 0;
  v_final_total NUMERIC;
  v_user_role app_role;
  v_max_discount_percent NUMERIC;
BEGIN
  -- Get user role
  SELECT role INTO v_user_role FROM public.user_roles WHERE user_id = p_user_id LIMIT 1;
  
  -- Set max discount based on role (admin: unlimited, pharmacist: 10%)
  IF v_user_role = 'admin' THEN
    v_max_discount_percent := 100;
  ELSE
    v_max_discount_percent := 10;
  END IF;

  -- First pass: calculate subtotal from DB prices
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_medicine_id := (v_item->>'medicine_id')::UUID;
    v_item_quantity := (v_item->>'quantity')::INTEGER;

    SELECT selling_price INTO v_current_price
    FROM public.medicines
    WHERE id = v_medicine_id;

    IF v_current_price IS NOT NULL THEN
      v_calculated_subtotal := v_calculated_subtotal + (v_item_quantity * v_current_price);
    END IF;
  END LOOP;

  -- Validate discount doesn't exceed max allowed
  IF p_discount_amount > 0 AND v_calculated_subtotal > 0 THEN
    DECLARE
      v_discount_percent NUMERIC;
    BEGIN
      v_discount_percent := (p_discount_amount / v_calculated_subtotal) * 100;
      IF v_discount_percent > v_max_discount_percent THEN
        RAISE EXCEPTION 'Discount exceeds maximum allowed (% for your role)', v_max_discount_percent || '%';
      END IF;
    END;
  END IF;

  -- Calculate final total
  v_final_total := GREATEST(v_calculated_subtotal - COALESCE(p_discount_amount, 0), 0);

  -- Validate total amount is positive
  IF v_final_total <= 0 AND v_calculated_subtotal > 0 THEN
    RAISE EXCEPTION 'Invalid total amount after discount';
  END IF;

  v_change_given := COALESCE(p_amount_paid, v_final_total) - v_final_total;
  IF v_change_given < 0 THEN v_change_given := 0; END IF;

  -- Create sale record with discount info
  INSERT INTO public.sales (
    user_id, total_amount, payment_method, amount_paid, change_given, 
    is_credit_sale, customer_id, notes, subtotal, discount_amount, discount_type
  )
  VALUES (
    p_user_id, v_final_total, p_payment_method, COALESCE(p_amount_paid, v_final_total), v_change_given, 
    p_is_credit_sale, p_customer_id, p_notes, v_calculated_subtotal, COALESCE(p_discount_amount, 0), p_discount_type
  )
  RETURNING id INTO v_sale_id;

  -- Process each item with row locking and price validation
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_medicine_id := (v_item->>'medicine_id')::UUID;
    v_item_quantity := (v_item->>'quantity')::INTEGER;

    -- Validate quantity is positive and reasonable
    IF v_item_quantity IS NULL OR v_item_quantity <= 0 OR v_item_quantity > 9999 THEN
      RAISE EXCEPTION 'Invalid quantity for %', v_item->>'medicine_name';
    END IF;

    -- Lock row and fetch current data including price
    SELECT quantity, selling_price INTO v_current_qty, v_current_price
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

    -- Insert sale item using VALIDATED price from database
    INSERT INTO public.sale_items (
      sale_id, medicine_id, medicine_name, quantity, unit_price, subtotal, dosage_instructions
    ) VALUES (
      v_sale_id,
      v_medicine_id,
      (v_item->>'medicine_name')::TEXT,
      v_item_quantity,
      v_current_price,
      v_item_quantity * v_current_price,
      (v_item->>'dosage_instructions')::TEXT
    );
  END LOOP;

  -- If credit sale, update customer due balance and log transaction
  IF p_is_credit_sale AND p_customer_id IS NOT NULL THEN
    UPDATE public.customers
    SET due_balance = COALESCE(due_balance, 0) + v_final_total
    WHERE id = p_customer_id;

    INSERT INTO public.credit_transactions (customer_id, sale_id, amount, transaction_type, user_id, notes)
    VALUES (p_customer_id, v_sale_id, v_final_total, 'credit', p_user_id, 'Credit sale');
  END IF;

  RETURN v_sale_id;
END;
$function$;
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      cash_drawer_sessions: {
        Row: {
          closed_at: string | null
          closing_balance: number | null
          discrepancy: number | null
          expected_balance: number | null
          id: string
          notes: string | null
          opened_at: string
          opening_balance: number
          shift_date: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          closing_balance?: number | null
          discrepancy?: number | null
          expected_balance?: number | null
          id?: string
          notes?: string | null
          opened_at?: string
          opening_balance?: number
          shift_date?: string
          status?: string
          user_id: string
        }
        Update: {
          closed_at?: string | null
          closing_balance?: number | null
          discrepancy?: number | null
          expected_balance?: number | null
          id?: string
          notes?: string | null
          opened_at?: string
          opening_balance?: number
          shift_date?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      credit_transactions: {
        Row: {
          amount: number
          created_at: string
          customer_id: string
          id: string
          notes: string | null
          sale_id: string | null
          transaction_type: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          customer_id: string
          id?: string
          notes?: string | null
          sale_id?: string | null
          transaction_type?: string
          user_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          customer_id?: string
          id?: string
          notes?: string | null
          sale_id?: string | null
          transaction_type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      customer_returns: {
        Row: {
          created_at: string
          customer_id: string | null
          id: string
          reason: string | null
          return_date: string
          sale_id: string | null
          status: string
          total_refund: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id?: string | null
          id?: string
          reason?: string | null
          return_date?: string
          sale_id?: string | null
          status?: string
          total_refund?: number
          user_id?: string | null
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          id?: string
          reason?: string | null
          return_date?: string
          sale_id?: string | null
          status?: string
          total_refund?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_returns_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_returns_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          address: string | null
          created_at: string
          due_balance: number | null
          email: string | null
          id: string
          name: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          due_balance?: number | null
          email?: string | null
          id?: string
          name: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          due_balance?: number | null
          email?: string | null
          id?: string
          name?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      drug_interactions: {
        Row: {
          created_at: string
          description: string
          drug1_name: string
          drug2_name: string
          id: string
          recommendation: string | null
          severity: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          drug1_name: string
          drug2_name: string
          id?: string
          recommendation?: string | null
          severity?: string
        }
        Update: {
          created_at?: string
          description?: string
          drug1_name?: string
          drug2_name?: string
          id?: string
          recommendation?: string | null
          severity?: string
        }
        Relationships: []
      }
      expenses: {
        Row: {
          amount: number
          category: string
          created_at: string
          description: string | null
          expense_date: string
          id: string
          payment_method: string | null
          reference_number: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          category: string
          created_at?: string
          description?: string | null
          expense_date?: string
          id?: string
          payment_method?: string | null
          reference_number?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          description?: string | null
          expense_date?: string
          id?: string
          payment_method?: string | null
          reference_number?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      inventory_forecasts: {
        Row: {
          avg_daily_sales: number | null
          created_at: string
          current_quantity: number
          forecast_date: string
          id: string
          medicine_id: string
          medicine_name: string
          predicted_stockout_date: string | null
          recommended_reorder_qty: number | null
          seasonal_factor: number | null
        }
        ComputedFields: never
        Insert: {
          avg_daily_sales?: number | null
          created_at?: string
          current_quantity?: number
          forecast_date?: string
          id?: string
          medicine_id: string
          medicine_name: string
          predicted_stockout_date?: string | null
          recommended_reorder_qty?: number | null
          seasonal_factor?: number | null
        }
        Update: {
          avg_daily_sales?: number | null
          created_at?: string
          current_quantity?: number
          forecast_date?: string
          id?: string
          medicine_id?: string
          medicine_name?: string
          predicted_stockout_date?: string | null
          recommended_reorder_qty?: number | null
          seasonal_factor?: number | null
        }
        Relationships: []
      }
      loyalty_points: {
        Row: {
          created_at: string
          customer_id: string
          id: string
          points: number
          tier: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          id?: string
          points?: number
          tier?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          id?: string
          points?: number
          tier?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_points_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: true
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      loyalty_transactions: {
        Row: {
          created_at: string
          customer_id: string
          description: string | null
          id: string
          points: number
          reference_id: string | null
          transaction_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          description?: string | null
          id?: string
          points: number
          reference_id?: string | null
          transaction_type: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          description?: string | null
          id?: string
          points?: number
          reference_id?: string | null
          transaction_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_transactions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      manufacturers: {
        Row: {
          address: string | null
          contact_person: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      medicines: {
        Row: {
          barcode: string | null
          batch_number: string
          category_id: string | null
          created_at: string
          expiry_date: string
          id: string
          low_stock_threshold: number
          manufacturer_id: string | null
          name: string
          purchase_price: number
          quantity: number
          selling_price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          barcode?: string | null
          batch_number: string
          category_id?: string | null
          created_at?: string
          expiry_date: string
          id?: string
          low_stock_threshold?: number
          manufacturer_id?: string | null
          name: string
          purchase_price: number
          quantity?: number
          selling_price: number
          updated_at?: string
        }
        Update: {
          barcode?: string | null
          batch_number?: string
          category_id?: string | null
          created_at?: string
          expiry_date?: string
          id?: string
          low_stock_threshold?: number
          manufacturer_id?: string | null
          name?: string
          purchase_price?: number
          quantity?: number
          selling_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "medicines_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medicines_manufacturer_id_fkey"
            columns: ["manufacturer_id"]
            isOneToOne: false
            referencedRelation: "manufacturers"
            referencedColumns: ["id"]
          },
        ]
      }
      narcotics_log: {
        Row: {
          balance_after: number
          created_at: string
          id: string
          medicine_id: string | null
          medicine_name: string
          notes: string | null
          patient_name: string | null
          prescriber_name: string | null
          prescription_number: string | null
          quantity: number
          transaction_type: string
          user_id: string | null
          witness_name: string | null
        }
        ComputedFields: never
        Insert: {
          balance_after: number
          created_at?: string
          id?: string
          medicine_id?: string | null
          medicine_name: string
          notes?: string | null
          patient_name?: string | null
          prescriber_name?: string | null
          prescription_number?: string | null
          quantity: number
          transaction_type: string
          user_id?: string | null
          witness_name?: string | null
        }
        Update: {
          balance_after?: number
          created_at?: string
          id?: string
          medicine_id?: string | null
          medicine_name?: string
          notes?: string | null
          patient_name?: string | null
          prescriber_name?: string | null
          prescription_number?: string | null
          quantity?: number
          transaction_type?: string
          user_id?: string | null
          witness_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "narcotics_log_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
        ]
      }
      online_order_items: {
        Row: {
          id: string
          medicine_id: string | null
          medicine_name: string
          order_id: string
          quantity: number
          subtotal: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          medicine_id?: string | null
          medicine_name: string
          order_id: string
          quantity: number
          subtotal: number
          unit_price: number
        }
        Update: {
          id?: string
          medicine_id?: string | null
          medicine_name?: string
          order_id?: string
          quantity?: number
          subtotal?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "online_order_items_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "online_order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "online_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      online_orders: {
        Row: {
          created_at: string
          customer_address: string | null
          customer_email: string | null
          customer_id: string | null
          customer_name: string
          customer_phone: string | null
          delivery_date: string | null
          id: string
          notes: string | null
          order_number: string
          payment_status: string
          status: string
          total_amount: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_address?: string | null
          customer_email?: string | null
          customer_id?: string | null
          customer_name: string
          customer_phone?: string | null
          delivery_date?: string | null
          id?: string
          notes?: string | null
          order_number: string
          payment_status?: string
          status?: string
          total_amount?: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          customer_address?: string | null
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string
          customer_phone?: string | null
          delivery_date?: string | null
          id?: string
          notes?: string | null
          order_number?: string
          payment_status?: string
          status?: string
          total_amount?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "online_orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      purchase_items: {
        Row: {
          id: string
          medicine_id: string | null
          medicine_name: string
          purchase_id: string
          quantity: number
          subtotal: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          medicine_id?: string | null
          medicine_name: string
          purchase_id: string
          quantity: number
          subtotal: number
          unit_price: number
        }
        Update: {
          id?: string
          medicine_id?: string | null
          medicine_name?: string
          purchase_id?: string
          quantity?: number
          subtotal?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "purchase_items_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_items_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_return_items: {
        Row: {
          id: string
          medicine_id: string | null
          medicine_name: string
          quantity: number
          return_id: string
          subtotal: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          medicine_id?: string | null
          medicine_name: string
          quantity: number
          return_id: string
          subtotal: number
          unit_price: number
        }
        Update: {
          id?: string
          medicine_id?: string | null
          medicine_name?: string
          quantity?: number
          return_id?: string
          subtotal?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "purchase_return_items_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_return_items_return_id_fkey"
            columns: ["return_id"]
            isOneToOne: false
            referencedRelation: "purchase_returns"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_returns: {
        Row: {
          created_at: string
          id: string
          purchase_id: string | null
          reason: string | null
          return_date: string
          status: string
          total_amount: number
          user_id: string | null
          vendor_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          purchase_id?: string | null
          reason?: string | null
          return_date?: string
          status?: string
          total_amount?: number
          user_id?: string | null
          vendor_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          purchase_id?: string | null
          reason?: string | null
          return_date?: string
          status?: string
          total_amount?: number
          user_id?: string | null
          vendor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_returns_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "purchases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_returns_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      purchases: {
        Row: {
          created_at: string
          id: string
          invoice_number: string | null
          paid_amount: number
          purchase_date: string
          status: string
          total_amount: number
          user_id: string | null
          vendor_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          invoice_number?: string | null
          paid_amount?: number
          purchase_date?: string
          status?: string
          total_amount?: number
          user_id?: string | null
          vendor_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          invoice_number?: string | null
          paid_amount?: number
          purchase_date?: string
          status?: string
          total_amount?: number
          user_id?: string | null
          vendor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchases_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      refill_reminders: {
        Row: {
          created_at: string
          customer_id: string
          days_supply: number
          id: string
          last_purchase_date: string
          medicine_id: string | null
          medicine_name: string
          reminder_date: string
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          days_supply: number
          id?: string
          last_purchase_date: string
          medicine_id?: string | null
          medicine_name: string
          reminder_date: string
          sent_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          days_supply?: number
          id?: string
          last_purchase_date?: string
          medicine_id?: string | null
          medicine_name?: string
          reminder_date?: string
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "refill_reminders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refill_reminders_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
        ]
      }
      return_items: {
        Row: {
          id: string
          medicine_id: string | null
          medicine_name: string
          quantity: number
          return_id: string
          subtotal: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          medicine_id?: string | null
          medicine_name: string
          quantity: number
          return_id: string
          subtotal: number
          unit_price: number
        }
        Update: {
          id?: string
          medicine_id?: string | null
          medicine_name?: string
          quantity?: number
          return_id?: string
          subtotal?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "return_items_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "return_items_return_id_fkey"
            columns: ["return_id"]
            isOneToOne: false
            referencedRelation: "customer_returns"
            referencedColumns: ["id"]
          },
        ]
      }
      sale_items: {
        Row: {
          dosage_instructions: string | null
          id: string
          medicine_id: string | null
          medicine_name: string
          quantity: number
          sale_id: string
          subtotal: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          dosage_instructions?: string | null
          id?: string
          medicine_id?: string | null
          medicine_name: string
          quantity: number
          sale_id: string
          subtotal: number
          unit_price: number
        }
        Update: {
          dosage_instructions?: string | null
          id?: string
          medicine_id?: string | null
          medicine_name?: string
          quantity?: number
          sale_id?: string
          subtotal?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "sale_items_medicine_id_fkey"
            columns: ["medicine_id"]
            isOneToOne: false
            referencedRelation: "medicines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_items_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      sales: {
        Row: {
          amount_paid: number | null
          change_given: number | null
          created_at: string
          customer_id: string | null
          discount_amount: number | null
          discount_type: string | null
          id: string
          is_credit_sale: boolean | null
          notes: string | null
          payment_method: string | null
          subtotal: number | null
          total_amount: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number | null
          change_given?: number | null
          created_at?: string
          customer_id?: string | null
          discount_amount?: number | null
          discount_type?: string | null
          id?: string
          is_credit_sale?: boolean | null
          notes?: string | null
          payment_method?: string | null
          subtotal?: number | null
          total_amount: number
          user_id?: string | null
        }
        Update: {
          amount_paid?: number | null
          change_given?: number | null
          created_at?: string
          customer_id?: string | null
          discount_amount?: number | null
          discount_type?: string | null
          id?: string
          is_credit_sale?: boolean | null
          notes?: string | null
          payment_method?: string | null
          subtotal?: number | null
          total_amount?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sales_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      sms_settings: {
        Row: {
          api_key: string | null
          created_at: string
          enabled: boolean | null
          id: string
          low_stock_sms: boolean | null
          order_confirmation_sms: boolean | null
          provider: string
          refill_reminder_sms: boolean | null
          sender_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          api_key?: string | null
          created_at?: string
          enabled?: boolean | null
          id?: string
          low_stock_sms?: boolean | null
          order_confirmation_sms?: boolean | null
          provider?: string
          refill_reminder_sms?: boolean | null
          sender_id?: string | null
          updated_at?: string
        }
        Update: {
          api_key?: string | null
          created_at?: string
          enabled?: boolean | null
          id?: string
          low_stock_sms?: boolean | null
          order_confirmation_sms?: boolean | null
          provider?: string
          refill_reminder_sms?: boolean | null
          sender_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      staff_shifts: {
        Row: {
          break_minutes: number | null
          created_at: string
          end_time: string
          id: string
          notes: string | null
          shift_date: string
          start_time: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          break_minutes?: number | null
          created_at?: string
          end_time: string
          id?: string
          notes?: string | null
          shift_date: string
          start_time: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          break_minutes?: number | null
          created_at?: string
          end_time?: string
          id?: string
          notes?: string | null
          shift_date?: string
          start_time?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          created_at: string
          description: string | null
          id: string
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vendors: {
        Row: {
          address: string | null
          contact_person: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      whatsapp_settings: {
        Row: {
          api_key: string | null
          business_phone: string | null
          created_at: string
          enabled: boolean | null
          id: string
          order_update_template: string | null
          order_updates: boolean | null
          promotional_messages: boolean | null
          refill_reminder_template: string | null
          refill_reminders: boolean | null
          updated_at: string
          webhook_url: string | null
          welcome_message: string | null
        }
        ComputedFields: never
        Insert: {
          api_key?: string | null
          business_phone?: string | null
          created_at?: string
          enabled?: boolean | null
          id?: string
          order_update_template?: string | null
          order_updates?: boolean | null
          promotional_messages?: boolean | null
          refill_reminder_template?: string | null
          refill_reminders?: boolean | null
          updated_at?: string
          webhook_url?: string | null
          welcome_message?: string | null
        }
        Update: {
          api_key?: string | null
          business_phone?: string | null
          created_at?: string
          enabled?: boolean | null
          id?: string
          order_update_template?: string | null
          order_updates?: boolean | null
          promotional_messages?: boolean | null
          refill_reminder_template?: string | null
          refill_reminders?: boolean | null
          updated_at?: string
          webhook_url?: string | null
          welcome_message?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      process_sale:
        | {
            Args: { p_items: Json; p_total_amount: number; p_user_id: string }
            Returns: string
          }
        | {
            Args: {
              p_amount_paid?: number
              p_customer_id?: string
              p_is_credit_sale?: boolean
              p_items: Json
              p_notes?: string
              p_payment_method?: string
              p_total_amount: number
              p_user_id: string
            }
            Returns: string
          }
        | {
            Args: {
              p_amount_paid?: number
              p_customer_id?: string
              p_discount_amount?: number
              p_discount_type?: string
              p_is_credit_sale?: boolean
              p_items: Json
              p_notes?: string
              p_payment_method?: string
              p_total_amount: number
              p_user_id: string
            }
            Returns: string
          }
    }
    Enums: {
      app_role: "admin" | "pharmacist"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "pharmacist"],
    },
  },
} as const

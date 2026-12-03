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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      admin_allowlist: {
        Row: {
          created_at: string
          email: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          created_at: string
          id: number
          intent: string | null
          message: string
          sender: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          intent?: string | null
          message: string
          sender: string
          session_id: string
        }
        Update: {
          created_at?: string
          id?: number
          intent?: string | null
          message?: string
          sender?: string
          session_id?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          contact: string
          created_at: string
          id: number
          message: string
          name: string
          status: string
        }
        ComputedFields: never
        Insert: {
          contact: string
          created_at?: string
          id?: number
          message: string
          name: string
          status?: string
        }
        Update: {
          contact?: string
          created_at?: string
          id?: number
          message?: string
          name?: string
          status?: string
        }
        Relationships: []
      }
      food_donations: {
        Row: {
          created_at: string
          donation_number: string
          donor_name: string
          donor_phone: string
          food_description: string
          id: number
          meal_date: string
          meal_slot: string
          meals_count: number
          ngo_id: number
          notes: string | null
          source_type: string
          status: string
          subscription_number: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          donation_number: string
          donor_name: string
          donor_phone: string
          food_description?: string
          id?: number
          meal_date?: string
          meal_slot?: string
          meals_count?: number
          ngo_id: number
          notes?: string | null
          source_type?: string
          status?: string
          subscription_number?: string | null
        }
        Update: {
          created_at?: string
          donation_number?: string
          donor_name?: string
          donor_phone?: string
          food_description?: string
          id?: number
          meal_date?: string
          meal_slot?: string
          meals_count?: number
          ngo_id?: number
          notes?: string | null
          source_type?: string
          status?: string
          subscription_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "food_donations_ngo_id_fkey"
            columns: ["ngo_id"]
            isOneToOne: false
            referencedRelation: "ngo_partners"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_plans: {
        Row: {
          badge: string | null
          created_at: string
          description: string
          dietary_type: string
          features: string[]
          id: number
          image_url: string | null
          is_active: boolean
          monthly_price: number
          name: string
          price_per_meal: number
          savings_pct: number
          slug: string
          tagline: string | null
          weekly_price: number
        }
        ComputedFields: never
        Insert: {
          badge?: string | null
          created_at?: string
          description: string
          dietary_type?: string
          features?: string[]
          id?: number
          image_url?: string | null
          is_active?: boolean
          monthly_price: number
          name: string
          price_per_meal: number
          savings_pct?: number
          slug: string
          tagline?: string | null
          weekly_price: number
        }
        Update: {
          badge?: string | null
          created_at?: string
          description?: string
          dietary_type?: string
          features?: string[]
          id?: number
          image_url?: string | null
          is_active?: boolean
          monthly_price?: number
          name?: string
          price_per_meal?: number
          savings_pct?: number
          slug?: string
          tagline?: string | null
          weekly_price?: number
        }
        Relationships: []
      }
      menu_items: {
        Row: {
          calories: number
          category: string
          created_at: string
          day_of_week: string
          description: string
          dietary_type: string
          id: number
          image_url: string | null
          is_available: boolean
          is_today_special: boolean
          items_breakdown: string | null
          meal_type: string
          name: string
          price: number
          protein_g: number
        }
        ComputedFields: never
        Insert: {
          calories?: number
          category?: string
          created_at?: string
          day_of_week?: string
          description: string
          dietary_type?: string
          id?: number
          image_url?: string | null
          is_available?: boolean
          is_today_special?: boolean
          items_breakdown?: string | null
          meal_type?: string
          name: string
          price: number
          protein_g?: number
        }
        Update: {
          calories?: number
          category?: string
          created_at?: string
          day_of_week?: string
          description?: string
          dietary_type?: string
          id?: number
          image_url?: string | null
          is_available?: boolean
          is_today_special?: boolean
          items_breakdown?: string | null
          meal_type?: string
          name?: string
          price?: number
          protein_g?: number
        }
        Relationships: []
      }
      ngo_partners: {
        Row: {
          address: string
          area: string
          contact_person: string | null
          created_at: string
          focus: string | null
          id: number
          is_active: boolean
          meals_received: number
          name: string
        }
        ComputedFields: never
        Insert: {
          address: string
          area: string
          contact_person?: string | null
          created_at?: string
          focus?: string | null
          id?: number
          is_active?: boolean
          meals_received?: number
          name: string
        }
        Update: {
          address?: string
          area?: string
          contact_person?: string | null
          created_at?: string
          focus?: string | null
          id?: number
          is_active?: boolean
          meals_received?: number
          name?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          id: number
          item_name: string
          item_type: string
          order_id: number
          price: number
          quantity: number
          total_price: number
        }
        ComputedFields: never
        Insert: {
          id?: number
          item_name: string
          item_type?: string
          order_id: number
          price: number
          quantity?: number
          total_price: number
        }
        Update: {
          id?: number
          item_name?: string
          item_type?: string
          order_id?: number
          price?: number
          quantity?: number
          total_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string
          customer_email: string | null
          customer_name: string
          customer_phone: string
          delivery_address: string
          delivery_area: string
          delivery_date: string
          delivery_fee: number
          delivery_slot: string
          discount: number
          id: number
          landmark: string | null
          order_number: string
          order_type: string
          payment_method: string
          payment_status: string
          pincode: string | null
          special_instructions: string | null
          status: string
          subtotal: number
          total_amount: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_email?: string | null
          customer_name: string
          customer_phone: string
          delivery_address: string
          delivery_area: string
          delivery_date?: string
          delivery_fee?: number
          delivery_slot?: string
          discount?: number
          id?: number
          landmark?: string | null
          order_number: string
          order_type?: string
          payment_method?: string
          payment_status?: string
          pincode?: string | null
          special_instructions?: string | null
          status?: string
          subtotal?: number
          total_amount?: number
        }
        Update: {
          created_at?: string
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string
          delivery_address?: string
          delivery_area?: string
          delivery_date?: string
          delivery_fee?: number
          delivery_slot?: string
          discount?: number
          id?: number
          landmark?: string | null
          order_number?: string
          order_type?: string
          payment_method?: string
          payment_status?: string
          pincode?: string | null
          special_instructions?: string | null
          status?: string
          subtotal?: number
          total_amount?: number
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          created_at: string
          customer_email: string | null
          customer_name: string
          customer_phone: string
          delivery_address: string
          delivery_area: string
          dietary_notes: string | null
          donated_dates: string[]
          duration: string
          end_date: string | null
          id: number
          meal_slot: string
          meals_delivered: number
          paused_dates: string[]
          plan_id: number
          start_date: string
          status: string
          subscription_number: string
          total_meals: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_email?: string | null
          customer_name: string
          customer_phone: string
          delivery_address: string
          delivery_area: string
          dietary_notes?: string | null
          donated_dates?: string[]
          duration?: string
          end_date?: string | null
          id?: number
          meal_slot?: string
          meals_delivered?: number
          paused_dates?: string[]
          plan_id: number
          start_date?: string
          status?: string
          subscription_number: string
          total_meals?: number
        }
        Update: {
          created_at?: string
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string
          delivery_address?: string
          delivery_area?: string
          dietary_notes?: string | null
          donated_dates?: string[]
          duration?: string
          end_date?: string | null
          id?: number
          meal_slot?: string
          meals_delivered?: number
          paused_dates?: string[]
          plan_id?: number
          start_date?: string
          status?: string
          subscription_number?: string
          total_meals?: number
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "meal_plans"
            referencedColumns: ["id"]
          },
        ]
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin"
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
      app_role: ["admin"],
    },
  },
} as const

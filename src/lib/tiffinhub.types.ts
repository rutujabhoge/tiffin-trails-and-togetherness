import type { Tables } from "@/integrations/supabase/types";

export type MenuItem = Tables<"menu_items">;
export type MealPlan = Tables<"meal_plans">;
export type NgoPartner = Tables<"ngo_partners">;
export type Order = Tables<"orders">;
export type OrderItem = Tables<"order_items">;
export type Subscription = Tables<"subscriptions">;
export type FoodDonation = Tables<"food_donations">;

export type CartItem = {
  id: number;
  name: string;
  price: number;
  imageUrl: string;
  category: string;
  quantity: number;
};

export type ChatAction = {
  label: string;
  to: "/" | "/menu" | "/plans" | "/track" | "/profile" | "/donate" | "/contact" | "/admin";
};

export type ChatReply = {
  reply: string;
  intent: string;
  action_buttons: ChatAction[];
  quick_chips: { label: string; query: string }[];
};

export type PublicDonation = Pick<
  FoodDonation,
  | "donation_number"
  | "donor_name"
  | "source_type"
  | "meal_date"
  | "meal_slot"
  | "meals_count"
  | "food_description"
  | "status"
> & {
  ngo_name: string;
  ngo_area: string;
};

export type AdminOrder = Order & { items: OrderItem[] };

export type CustomerPortalData = {
  subscription: (Subscription & { plan: MealPlan | null }) | null;
  orders: Order[];
  donations: PublicDonation[];
};
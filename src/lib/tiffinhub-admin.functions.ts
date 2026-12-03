import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { getDateInIndia, MENU_DAYS } from "@/lib/tiffinhub-logic";
import type { AdminOrder, FoodDonation, MealPlan, MenuItem, NgoPartner, Order, OrderItem, Subscription } from "@/lib/tiffinhub.types";

type AdminContext = {
  supabase: SupabaseClient<Database>;
  userId: string;
};

async function assertAdmin(context: AdminContext): Promise<void> {
  const { data, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (error || data !== true) throw new Error("Kitchen admin access is required.");
}

async function serviceClient() {
  const { getServiceClient } = await import("@/lib/cloud.server");
  return getServiceClient();
}

export const checkTiffinAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    return !error && data === true;
  });

export const getAdminDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const service = await serviceClient();
    const [ordersResult, subscriptionsResult, donationsResult, partnersResult, recentResult, contactResult] = await Promise.all([
      service.from("orders").select("id,total_amount,status,delivery_date"),
      service.from("subscriptions").select("id,status"),
      service.from("food_donations").select("id,status"),
      service.from("ngo_partners").select("meals_received"),
      service
        .from("orders")
        .select("id,order_number,customer_name,customer_phone,delivery_area,delivery_slot,delivery_date,status,payment_status,total_amount,created_at")
        .order("created_at", { ascending: false })
        .limit(8),
      service.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(5),
    ]);
    if (ordersResult.error || subscriptionsResult.error || donationsResult.error || partnersResult.error || recentResult.error || contactResult.error) {
      throw new Error("The kitchen dashboard is temporarily unavailable.");
    }

    const orders = ordersResult.data ?? [];
    const subscriptions = subscriptionsResult.data ?? [];
    const donations = donationsResult.data ?? [];
    const partners = partnersResult.data ?? [];
    const today = getDateInIndia();
    return {
      totalOrders: orders.length,
      revenue: orders.reduce((total, order) => total + Number(order.total_amount), 0),
      todayOrders: orders.filter((order) => order.delivery_date === today).length,
      kitchenQueue: orders.filter((order) => order.status === "placed" || order.status === "cooking").length,
      outForDelivery: orders.filter((order) => order.status === "out_for_delivery").length,
      activeSubscriptions: subscriptions.filter((subscription) => subscription.status === "active").length,
      mealsShared: partners.reduce((total, partner) => total + partner.meals_received, 0),
      scheduledDonations: donations.filter((donation) => donation.status !== "delivered_to_ngo").length,
      recentOrders: recentResult.data ?? [],
      recentMessages: contactResult.data ?? [],
    };
  });

const orderStatusSchema = z.enum(["placed", "cooking", "out_for_delivery", "delivered", "cancelled"]);
const donationStatusSchema = z.enum(["scheduled", "picked_up", "delivered_to_ngo"]);

export const getAdminOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ status: z.union([z.literal("all"), orderStatusSchema]) }))
  .handler(async ({ context, data }): Promise<AdminOrder[]> => {
    await assertAdmin(context);
    const service = await serviceClient();
    let query = service.from("orders").select("*").order("created_at", { ascending: false }).limit(150);
    if (data.status !== "all") query = query.eq("status", data.status);
    const { data: orders, error } = await query;
    if (error) throw new Error("The order list is temporarily unavailable.");
    const orderRows = orders ?? [];
    if (orderRows.length === 0) return [];
    const { data: itemRows, error: itemsError } = await service
      .from("order_items")
      .select("*")
      .in("order_id", orderRows.map((order) => order.id));
    if (itemsError) throw new Error("The order list is temporarily unavailable.");
    const itemsByOrder = new Map<number, OrderItem[]>();
    for (const item of itemRows ?? []) {
      itemsByOrder.set(item.order_id, [...(itemsByOrder.get(item.order_id) ?? []), item]);
    }
    return orderRows.map((order) => ({ ...order, items: itemsByOrder.get(order.id) ?? [] }));
  });

export const updateAdminOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.number().int().positive(), status: orderStatusSchema }))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const service = await serviceClient();
    const { error } = await service
      .from("orders")
      .update({ status: data.status, ...(data.status === "delivered" ? { payment_status: "paid" } : {}) })
      .eq("id", data.id);
    if (error) throw new Error("We couldn't update that order status.");
    return { success: true, status: data.status };
  });

export const getAdminMenu = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ day: z.union([z.literal("all"), z.enum(MENU_DAYS)]) }))
  .handler(async ({ context, data }): Promise<MenuItem[]> => {
    await assertAdmin(context);
    const service = await serviceClient();
    let query = service.from("menu_items").select("*").order("day_of_week").order("name");
    if (data.day !== "all") query = query.eq("day_of_week", data.day);
    const { data: items, error } = await query;
    if (error) throw new Error("The menu editor is temporarily unavailable.");
    return items ?? [];
  });

const menuItemSchema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.enum(["thali", "combo", "addon", "special"]),
  meal_type: z.enum(["lunch", "dinner", "both"]),
  day_of_week: z.enum(["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "all"]),
  dietary_type: z.enum(["veg", "non_veg", "jain", "fitness"]),
  description: z.string().trim().min(5).max(1000),
  items_breakdown: z.string().trim().max(1000).optional(),
  calories: z.number().int().min(0).max(5000),
  protein_g: z.number().int().min(0).max(500),
  price: z.number().min(0).max(10000),
});

export const addAdminMenuItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(menuItemSchema)
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const service = await serviceClient();
    const imageUrl = data.dietary_type === "non_veg"
      ? "/__l5e/assets-v1/4124d181-0194-4fd0-931b-c814a2ab9968/chicken-curry.jpg"
      : data.dietary_type === "fitness"
        ? "/__l5e/assets-v1/69b25735-dc1e-40af-b85c-d5a6ec7a0c75/fitness-bowl.jpg"
        : "/__l5e/assets-v1/fcaa4301-381c-49dc-8084-dd524729314b/tiffin-thali.jpg";
    const { error } = await service.from("menu_items").insert({
      ...data,
      items_breakdown: data.items_breakdown || null,
      image_url: imageUrl,
      is_available: true,
      is_today_special: false,
    });
    if (error) throw new Error("We couldn't add that menu item.");
    return { success: true };
  });

export const setAdminMenuAvailability = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.number().int().positive(), is_available: z.boolean() }))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const service = await serviceClient();
    const { error } = await service.from("menu_items").update({ is_available: data.is_available }).eq("id", data.id);
    if (error) throw new Error("We couldn't update that item's availability.");
    return { success: true, is_available: data.is_available };
  });

export const getAdminSubscriptions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Array<Subscription & { plan: MealPlan | null }>> => {
    await assertAdmin(context);
    const service = await serviceClient();
    const [subscriptionResult, planResult] = await Promise.all([
      service.from("subscriptions").select("*").order("created_at", { ascending: false }).limit(150),
      service.from("meal_plans").select("*"),
    ]);
    if (subscriptionResult.error || planResult.error) throw new Error("The subscriber list is temporarily unavailable.");
    const plansById = new Map((planResult.data ?? []).map((plan) => [plan.id, plan]));
    return (subscriptionResult.data ?? []).map((subscription) => ({
      ...subscription,
      plan: plansById.get(subscription.plan_id) ?? null,
    }));
  });

export const getAdminDonations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ status: z.union([z.literal("all"), donationStatusSchema]) }))
  .handler(async ({ context, data }): Promise<Array<FoodDonation & { partner: NgoPartner | null }>> => {
    await assertAdmin(context);
    const service = await serviceClient();
    let query = service.from("food_donations").select("*").order("created_at", { ascending: false }).limit(150);
    if (data.status !== "all") query = query.eq("status", data.status);
    const [donationResult, partnerResult] = await Promise.all([
      query,
      service.from("ngo_partners").select("*"),
    ]);
    if (donationResult.error || partnerResult.error) throw new Error("The donation list is temporarily unavailable.");
    const partnerById = new Map((partnerResult.data ?? []).map((partner) => [partner.id, partner]));
    return (donationResult.data ?? []).map((donation) => ({
      ...donation,
      partner: partnerById.get(donation.ngo_id) ?? null,
    }));
  });

export const updateAdminDonationStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.number().int().positive(), status: donationStatusSchema }))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const service = await serviceClient();
    const { error } = await service.from("food_donations").update({ status: data.status }).eq("id", data.id);
    if (error) throw new Error("We couldn't update that donation status.");
    return { success: true, status: data.status };
  });

export const updateAdminContactStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.number().int().positive(), status: z.enum(["new", "replied", "closed"]) }))
  .handler(async ({ context, data }) => {
    await assertAdmin(context);
    const service = await serviceClient();
    const { error } = await service.from("contact_messages").update({ status: data.status }).eq("id", data.id);
    if (error) throw new Error("We couldn't update that message.");
    return { success: true, status: data.status };
  });
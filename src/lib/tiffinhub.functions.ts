import { createServerFn } from "@tanstack/react-start";
import { GatewayError, streamChatCompletion } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import {
  addDaysToDate,
  deliveryFeeForSubtotal,
  getDateInIndia,
  getTodayInIndia,
  MEAL_SLOT_TIMES,
  MENU_DAYS,
  SERVICEABLE_AREAS,
  subscriptionMealCount,
} from "@/lib/tiffinhub-logic";
import type {
  ChatReply,
  MealPlan,
  MenuItem,
  NgoPartner,
  PublicDonation,
} from "@/lib/tiffinhub.types";
import type { DietaryFilter } from "@/lib/tiffinhub-logic";

async function publicClient() {
  const { createPublicDataClient } = await import("@/lib/cloud.server");
  return createPublicDataClient();
}

async function serviceClient() {
  const { getServiceClient } = await import("@/lib/cloud.server");
  return getServiceClient();
}

async function readCatalog() {
  const client = await publicClient();
  const [menuResult, planResult, ngoResult] = await Promise.all([
    client.from("menu_items").select("*").eq("is_available", true).order("price"),
    client.from("meal_plans").select("*").eq("is_active", true).order("price_per_meal"),
    client.from("ngo_partners").select("*").eq("is_active", true).order("name"),
  ]);

  if (menuResult.error || planResult.error || ngoResult.error) {
    throw new Error("TiffinHub information is temporarily unavailable.");
  }

  return {
    menuItems: menuResult.data ?? [],
    mealPlans: planResult.data ?? [],
    ngoPartners: ngoResult.data ?? [],
  };
}

function makeReference(prefix: "TF" | "SUB" | "DON"): string {
  return `${prefix}-${crypto.randomUUID().replaceAll("-", "").slice(0, 8).toUpperCase()}`;
}

function safeDonations(
  donations: Array<{
    donation_number: string;
    donor_name: string;
    source_type: string;
    ngo_id: number;
    meal_date: string;
    meal_slot: string;
    meals_count: number;
    food_description: string;
    status: string;
  }>,
  partners: NgoPartner[],
): PublicDonation[] {
  const partnerById = new Map(partners.map((partner) => [partner.id, partner]));
  return donations.flatMap((donation) => {
    const partner = partnerById.get(donation.ngo_id);
    if (!partner) return [];
    return [
      {
        donation_number: donation.donation_number,
        donor_name: donation.donor_name,
        source_type: donation.source_type,
        meal_date: donation.meal_date,
        meal_slot: donation.meal_slot,
        meals_count: donation.meals_count,
        food_description: donation.food_description,
        status: donation.status,
        ngo_name: partner.name,
        ngo_area: partner.area,
      },
    ];
  });
}

async function findSubscription(subscriptionNumber: string, phone: string) {
  const client = await serviceClient();
  const { data, error } = await client
    .from("subscriptions")
    .select("*")
    .eq("subscription_number", subscriptionNumber)
    .eq("customer_phone", phone)
    .maybeSingle();

  if (error) throw new Error("Could not check that subscription. Please try again.");
  return data;
}

export const getLandingData = createServerFn({ method: "GET" }).handler(async () => {
  const catalog = await readCatalog();
  const today = getTodayInIndia();
  const dayItems = catalog.menuItems.filter(
    (item) => item.category !== "addon" && (item.day_of_week === today || item.day_of_week === "all"),
  );
  let todayItems = [
    ...dayItems.filter((item) => item.is_today_special),
    ...dayItems.filter((item) => !item.is_today_special),
  ];
  if (todayItems.length < 4) {
    todayItems = [...todayItems, ...catalog.menuItems.filter((item) => item.category !== "addon" && !dayItems.includes(item))];
  }

  return {
    today,
    todayItems: todayItems.slice(0, 6),
    plans: catalog.mealPlans,
    impact: catalog.ngoPartners.reduce((total, partner) => total + partner.meals_received, 0),
  };
});

const menuSearchSchema = z.object({
  day: z.enum(MENU_DAYS),
  meal: z.enum(["all", "lunch", "dinner"]),
  diet: z.enum(["all", "veg", "jain", "fitness", "non_veg"]),
});

export const getMenuData = createServerFn({ method: "GET" })
  .inputValidator(menuSearchSchema)
  .handler(async ({ data }) => {
    const catalog = await readCatalog();
    const items = catalog.menuItems.filter((item) => {
      const dayMatches = item.day_of_week === data.day || item.day_of_week === "all";
      const mealMatches = data.meal === "all" || item.meal_type === data.meal || item.meal_type === "both";
      const dietMatches = data.diet === "all" || item.dietary_type === data.diet;
      return dayMatches && mealMatches && dietMatches && item.category !== "addon";
    });
    const addons = catalog.menuItems.filter((item) => item.category === "addon");
    return { items, addons };
  });

export const getPlansData = createServerFn({ method: "GET" }).handler(async () => {
  const catalog = await readCatalog();
  return catalog.mealPlans;
});

export const getDonationHubData = createServerFn({ method: "GET" }).handler(async () => {
  const catalog = await readCatalog();
  const client = await serviceClient();
  const { data, error } = await client
    .from("food_donations")
    .select("donation_number,donor_name,source_type,ngo_id,meal_date,meal_slot,meals_count,food_description,status")
    .order("created_at", { ascending: false })
    .limit(10);
  if (error) throw new Error("Community updates are temporarily unavailable.");

  return {
    partners: catalog.ngoPartners,
    donations: safeDonations(data ?? [], catalog.ngoPartners),
    totalMeals: catalog.ngoPartners.reduce((total, partner) => total + partner.meals_received, 0),
  };
});

const orderSchema = z.object({
  customer_name: z.string().trim().min(2).max(120),
  customer_phone: z.string().trim().min(8).max(20),
  customer_email: z.union([z.string().trim().email().max(120), z.literal("")]).optional(),
  delivery_address: z.string().trim().min(5).max(500),
  delivery_area: z.enum(SERVICEABLE_AREAS),
  pincode: z.string().trim().max(10).optional(),
  landmark: z.string().trim().max(150).optional(),
  delivery_slot: z.enum(["lunch", "dinner"]),
  delivery_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  special_instructions: z.string().trim().max(500).optional(),
  payment_method: z.enum(["cod", "upi"]),
  items: z.array(z.object({ id: z.number().int().positive(), quantity: z.number().int().min(1).max(10) })).min(1).max(20),
});

export const createOrder = createServerFn({ method: "POST" })
  .inputValidator(orderSchema)
  .handler(async ({ data }) => {
    const service = await serviceClient();
    const quantities = new Map<number, number>();
    for (const item of data.items) {
      quantities.set(item.id, (quantities.get(item.id) ?? 0) + item.quantity);
    }
    const itemIds = [...quantities.keys()];
    const { data: menuRows, error: menuError } = await service
      .from("menu_items")
      .select("id,name,category,price,image_url,is_available")
      .in("id", itemIds);
    if (menuError || !menuRows || menuRows.length !== itemIds.length) {
      throw new Error("One or more meals are no longer available.");
    }

    const availableItems = menuRows.filter((item) => item.is_available);
    if (availableItems.length !== itemIds.length) {
      throw new Error("One or more meals are sold out. Please refresh your cart.");
    }

    const itemRows = availableItems.map((item) => {
      const quantity = quantities.get(item.id) ?? 0;
      const price = Number(item.price);
      return {
        item_name: item.name,
        item_type: item.category === "addon" ? "addon" : "menu_item",
        quantity,
        price,
        total_price: price * quantity,
      };
    });
    const subtotal = itemRows.reduce((total, item) => total + item.total_price, 0);
    const deliveryFee = deliveryFeeForSubtotal(subtotal);
    const orderNumber = makeReference("TF");

    const { data: order, error: orderError } = await service
      .from("orders")
      .insert({
        order_number: orderNumber,
        customer_name: data.customer_name,
        customer_phone: data.customer_phone,
        customer_email: data.customer_email || null,
        delivery_address: data.delivery_address,
        delivery_area: data.delivery_area,
        pincode: data.pincode || null,
        landmark: data.landmark || null,
        delivery_slot: data.delivery_slot,
        delivery_date: data.delivery_date,
        special_instructions: data.special_instructions || null,
        order_type: "single",
        payment_method: data.payment_method,
        payment_status: data.payment_method === "upi" ? "paid" : "pending",
        status: "placed",
        subtotal,
        delivery_fee: deliveryFee,
        discount: 0,
        total_amount: subtotal + deliveryFee,
      })
      .select("id,order_number")
      .single();
    if (orderError || !order) throw new Error("We couldn't place that order. Please try again.");

    const { error: itemError } = await service
      .from("order_items")
      .insert(itemRows.map((item) => ({ ...item, order_id: order.id })));
    if (itemError) {
      await service.from("orders").delete().eq("id", order.id);
      throw new Error("We couldn't finish saving the order. Please try again.");
    }

    return {
      order_number: order.order_number,
      total_amount: subtotal + deliveryFee,
      delivery_fee: deliveryFee,
    };
  });

const trackSchema = z.object({
  order_number: z.string().trim().min(4).max(30),
  customer_phone: z.string().trim().min(8).max(20),
});

export const trackOrder = createServerFn({ method: "GET" })
  .inputValidator(trackSchema)
  .handler(async ({ data }) => {
    const service = await serviceClient();
    const { data: order, error } = await service
      .from("orders")
      .select("*")
      .eq("order_number", data.order_number.toUpperCase())
      .eq("customer_phone", data.customer_phone)
      .maybeSingle();
    if (error) throw new Error("We couldn't look up that order right now.");
    if (!order) return null;

    const { data: items, error: itemsError } = await service
      .from("order_items")
      .select("*")
      .eq("order_id", order.id);
    if (itemsError) throw new Error("We couldn't load those order details.");
    return { ...order, items: items ?? [] };
  });

const subscriptionSchema = z.object({
  plan_id: z.number().int().positive(),
  customer_name: z.string().trim().min(2).max(120),
  customer_phone: z.string().trim().min(8).max(20),
  customer_email: z.union([z.string().trim().email().max(120), z.literal("")]).optional(),
  delivery_area: z.enum(SERVICEABLE_AREAS),
  delivery_address: z.string().trim().min(5).max(500),
  duration: z.enum(["weekly", "monthly"]),
  meal_slot: z.enum(["lunch", "dinner", "both"]),
  dietary_notes: z.string().trim().max(300).optional(),
});

export const createSubscription = createServerFn({ method: "POST" })
  .inputValidator(subscriptionSchema)
  .handler(async ({ data }) => {
    const service = await serviceClient();
    const { data: plan, error: planError } = await service
      .from("meal_plans")
      .select("id")
      .eq("id", data.plan_id)
      .eq("is_active", true)
      .maybeSingle();
    if (planError || !plan) throw new Error("That meal plan is no longer available.");

    const startDate = addDaysToDate(getDateInIndia(), 1);
    const mealCount = subscriptionMealCount(data.duration, data.meal_slot);
    const { data: subscription, error } = await service
      .from("subscriptions")
      .insert({
        subscription_number: makeReference("SUB"),
        customer_name: data.customer_name,
        customer_phone: data.customer_phone,
        customer_email: data.customer_email || null,
        delivery_area: data.delivery_area,
        delivery_address: data.delivery_address,
        plan_id: plan.id,
        duration: data.duration,
        meal_slot: data.meal_slot,
        start_date: startDate,
        end_date: addDaysToDate(startDate, data.duration === "weekly" ? 7 : 30),
        total_meals: mealCount,
        meals_delivered: 0,
        status: "active",
        dietary_notes: data.dietary_notes || null,
      })
      .select("subscription_number")
      .single();
    if (error || !subscription) throw new Error("We couldn't start that subscription. Please try again.");

    return { subscription_number: subscription.subscription_number };
  });

const customerKeySchema = z.object({
  subscription_number: z.string().trim().min(4).max(30),
  customer_phone: z.string().trim().min(8).max(20),
});

export const getCustomerPortalData = createServerFn({ method: "GET" })
  .inputValidator(customerKeySchema)
  .handler(async ({ data }) => {
    const subscription = await findSubscription(data.subscription_number, data.customer_phone);
    if (!subscription) return { subscription: null, orders: [], donations: [] };

    const service = await serviceClient();
    const [planResult, orderResult, donationResult] = await Promise.all([
      service.from("meal_plans").select("*").eq("id", subscription.plan_id).maybeSingle(),
      service.from("orders").select("*").eq("customer_phone", data.customer_phone).order("created_at", { ascending: false }).limit(5),
      service
        .from("food_donations")
        .select("donation_number,donor_name,source_type,ngo_id,meal_date,meal_slot,meals_count,food_description,status")
        .eq("donor_phone", data.customer_phone)
        .order("created_at", { ascending: false })
        .limit(5),
    ]);
    if (planResult.error || orderResult.error || donationResult.error) {
      throw new Error("We couldn't load your customer portal. Please try again.");
    }
    const partnersResult = await service.from("ngo_partners").select("*").eq("is_active", true);
    if (partnersResult.error) throw new Error("We couldn't load partner details.");

    return {
      subscription: { ...subscription, plan: planResult.data },
      orders: orderResult.data ?? [],
      donations: safeDonations(donationResult.data ?? [], partnersResult.data ?? []),
    };
  });

export const pauseSubscriptionDate = createServerFn({ method: "POST" })
  .inputValidator(customerKeySchema.extend({ pause_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }))
  .handler(async ({ data }) => {
    const subscription = await findSubscription(data.subscription_number, data.customer_phone);
    if (!subscription) throw new Error("We couldn't match that subscription and phone number.");
    const pausedDates = subscription.paused_dates ?? [];
    if (pausedDates.includes(data.pause_date)) return { success: true, paused_dates: pausedDates, end_date: subscription.end_date };
    if ((subscription.donated_dates ?? []).includes(data.pause_date)) {
      throw new Error("That meal has already been transferred to a partner.");
    }

    const service = await serviceClient();
    const endDate = addDaysToDate(subscription.end_date ?? getDateInIndia(), 1);
    const updatedDates = [...pausedDates, data.pause_date];
    const { error } = await service
      .from("subscriptions")
      .update({ paused_dates: updatedDates, end_date: endDate })
      .eq("id", subscription.id);
    if (error) throw new Error("We couldn't pause that delivery date.");
    return { success: true, paused_dates: updatedDates, end_date: endDate };
  });

export const resumeSubscriptionDate = createServerFn({ method: "POST" })
  .inputValidator(customerKeySchema.extend({ resume_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }))
  .handler(async ({ data }) => {
    const subscription = await findSubscription(data.subscription_number, data.customer_phone);
    if (!subscription) throw new Error("We couldn't match that subscription and phone number.");
    const pausedDates = subscription.paused_dates ?? [];
    if (!pausedDates.includes(data.resume_date)) throw new Error("That date is not paused.");

    const updatedDates = pausedDates.filter((date) => date !== data.resume_date);
    const service = await serviceClient();
    const { error } = await service.from("subscriptions").update({ paused_dates: updatedDates }).eq("id", subscription.id);
    if (error) throw new Error("We couldn't resume that delivery date.");
    return { success: true, paused_dates: updatedDates };
  });

const subscriptionDonationSchema = customerKeySchema.extend({
  ngo_id: z.number().int().positive(),
  donate_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().trim().max(300).optional(),
});

export const donateSubscriptionMeal = createServerFn({ method: "POST" })
  .inputValidator(subscriptionDonationSchema)
  .handler(async ({ data }) => {
    const subscription = await findSubscription(data.subscription_number, data.customer_phone);
    if (!subscription) throw new Error("We couldn't match that subscription and phone number.");
    if ((subscription.donated_dates ?? []).includes(data.donate_date)) throw new Error("That meal has already been transferred.");
    if ((subscription.paused_dates ?? []).includes(data.donate_date)) throw new Error("Resume that date before transferring the meal.");

    const service = await serviceClient();
    const [planResult, ngoResult] = await Promise.all([
      service.from("meal_plans").select("name").eq("id", subscription.plan_id).maybeSingle(),
      service.from("ngo_partners").select("id,name,area,meals_received").eq("id", data.ngo_id).eq("is_active", true).maybeSingle(),
    ]);
    if (planResult.error || ngoResult.error || !ngoResult.data) throw new Error("Choose an active Nagpur partner.");

    const mealsCount = subscription.meal_slot === "both" ? 2 : 1;
    const donationNumber = makeReference("DON");
    const { error: donationError } = await service.from("food_donations").insert({
      donation_number: donationNumber,
      donor_name: subscription.customer_name,
      donor_phone: subscription.customer_phone,
      source_type: "subscription_transfer",
      subscription_number: subscription.subscription_number,
      ngo_id: ngoResult.data.id,
      meal_slot: subscription.meal_slot,
      meal_date: data.donate_date,
      meals_count: mealsCount,
      food_description: `${planResult.data?.name ?? "Homestyle Tiffin"} (Transferred to NGO)`,
      status: "scheduled",
      notes: data.notes || "Subscriber meal transferred to a Nagpur partner.",
    });
    if (donationError) throw new Error("We couldn't transfer that meal. Please try again.");

    const donatedDates = [...(subscription.donated_dates ?? []), data.donate_date];
    const [subUpdate, ngoUpdate] = await Promise.all([
      service
        .from("subscriptions")
        .update({ donated_dates: donatedDates, meals_delivered: Math.min(subscription.total_meals, subscription.meals_delivered + mealsCount) })
        .eq("id", subscription.id),
      service.from("ngo_partners").update({ meals_received: ngoResult.data.meals_received + mealsCount }).eq("id", ngoResult.data.id),
    ]);
    if (subUpdate.error || ngoUpdate.error) throw new Error("The transfer was recorded, but its impact count needs attention.");
    return { success: true, donation_number: donationNumber, ngo_name: ngoResult.data.name, donated_dates: donatedDates };
  });

const directDonationSchema = z.object({
  donor_name: z.string().trim().min(2).max(120),
  donor_phone: z.string().trim().min(8).max(20),
  ngo_id: z.number().int().positive(),
  meals_count: z.number().int().min(1).max(50),
  meal_slot: z.enum(["lunch", "dinner"]),
  meal_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().trim().max(300).optional(),
});

export const createDirectDonation = createServerFn({ method: "POST" })
  .inputValidator(directDonationSchema)
  .handler(async ({ data }) => {
    const service = await serviceClient();
    const { data: partner, error: partnerError } = await service
      .from("ngo_partners")
      .select("id,name,meals_received")
      .eq("id", data.ngo_id)
      .eq("is_active", true)
      .maybeSingle();
    if (partnerError || !partner) throw new Error("Choose an active Nagpur partner.");

    const donationNumber = makeReference("DON");
    const { error: donationError } = await service.from("food_donations").insert({
      donation_number: donationNumber,
      donor_name: data.donor_name,
      donor_phone: data.donor_phone,
      source_type: "direct_sponsor",
      ngo_id: data.ngo_id,
      meal_slot: data.meal_slot,
      meal_date: data.meal_date,
      meals_count: data.meals_count,
      food_description: `${data.meals_count} Homestyle Veg Thali(s) (Sponsored)`,
      status: "scheduled",
      notes: data.notes || "Community-sponsored meals for a Nagpur partner.",
    });
    if (donationError) throw new Error("We couldn't record that meal sponsorship.");

    const { error: countError } = await service
      .from("ngo_partners")
      .update({ meals_received: partner.meals_received + data.meals_count })
      .eq("id", partner.id);
    if (countError) throw new Error("The meals were recorded, but the partner count needs attention.");
    return { success: true, donation_number: donationNumber, ngo_name: partner.name };
  });

const contactMessageSchema = z.object({
  name: z.string().trim().min(2).max(120),
  contact: z.string().trim().min(5).max(150),
  message: z.string().trim().min(5).max(2000),
});

export const sendContactMessage = createServerFn({ method: "POST" })
  .inputValidator(contactMessageSchema)
  .handler(async ({ data }) => {
    const service = await serviceClient();
    const { error } = await service.from("contact_messages").insert(data);
    if (error) throw new Error("We couldn't save your message. Please try again.");
    return { success: true };
  });

const chatbotSchema = z.object({
  message: z.string().trim().max(500),
  session_id: z.string().trim().max(80),
});

function formatMenuSuggestions(items: MenuItem[]): string {
  if (items.length === 0) return "The menu for that filter is being updated. Try another meal or day.";
  return items
    .slice(0, 5)
    .map((item) => `${item.name} — ₹${Math.round(Number(item.price))} · ${item.description}`)
    .join("\n");
}

function safeQuestionForModel(question: string): string {
  return question
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, "[email removed]")
    .replace(/\b(?:\+?91[\s-]?)?[6-9]\d{9}\b/g, "[phone removed]")
    .replace(/\b(?:TF|SUB|DON)-?\d+\b/gi, "[record reference removed]");
}

async function askGemini(question: string, menuItems: MenuItem[], mealPlans: MealPlan[]): Promise<string | null> {
  try {
    const menuSummary = menuItems.map((item) => `${item.name}: ₹${Math.round(Number(item.price))}, ${item.dietary_type}, ${item.meal_type}`).join("\n");
    const planSummary = mealPlans.map((plan) => `${plan.name}: ₹${Math.round(Number(plan.price_per_meal))}/meal, weekly ₹${Math.round(Number(plan.weekly_price))}, monthly ₹${Math.round(Number(plan.monthly_price))}`).join("\n");
    const stream = await streamChatCompletion({
      model: "google/gemini-3.8-flash",
      max_tokens: 1024,
      messages: [
        {
          role: "system",
          content: `You are TiffinBot, a warm assistant for TiffinHub, a homestyle tiffin service in Nagpur. Keep replies concise. Use only these current catalog facts; never invent prices, menu availability, delivery status, or customer data. Direct order-status questions to /track, where the customer must provide both order number and phone. Mention that UPI is a simulated demo option, not a live payment.\n\nAvailable menu:\n${menuSummary}\n\nActive plans:\n${planSummary}`,
        },
        { role: "user", content: safeQuestionForModel(question) },
      ],
    });

    let response = "";
    for await (const event of stream) {
      if ("choices" in event) {
        for (const choice of event.choices) {
          if (typeof choice.delta.content === "string") response += choice.delta.content;
        }
      }
    }
    return response.trim() || null;
  } catch (error) {
    if (error instanceof GatewayError) {
      console.warn("TiffinBot model call failed", { code: error.code, httpStatus: error.httpStatus, recovery: error.recovery });
    } else {
      console.warn("TiffinBot model call failed.");
    }
    return null;
  }
}

export const chatWithTiffinBot = createServerFn({ method: "POST" })
  .inputValidator(chatbotSchema)
  .handler(async ({ data }): Promise<ChatReply> => {
    const text = data.message.toLowerCase();
    const catalog = await readCatalog();
    const today = getTodayInIndia();
    const todayMenu = catalog.menuItems.filter((item) => item.day_of_week === today || item.day_of_week === "all");
    const actions = (values: ChatReply["action_buttons"]): ChatReply["action_buttons"] => values;
    let reply: ChatReply | null = null;

    if (/\b(hi|hello|hey|namaste|good morning|good evening)\b/.test(text)) {
      reply = {
        reply: "Namaste! I can help with today's menu, meal plans, Jain and fitness options, delivery areas, and subscriptions.",
        intent: "greeting",
        action_buttons: actions([{ label: "Browse the menu", to: "/menu" }, { label: "Compare plans", to: "/plans" }]),
        quick_chips: [],
      };
    } else if (/(today|menu|lunch|dinner|special)/.test(text)) {
      const filtered = text.includes("jain")
        ? todayMenu.filter((item) => item.dietary_type === "jain")
        : text.includes("dinner")
          ? todayMenu.filter((item) => item.meal_type === "dinner" || item.meal_type === "both")
          : text.includes("lunch")
            ? todayMenu.filter((item) => item.meal_type === "lunch" || item.meal_type === "both")
            : todayMenu;
      reply = {
        reply: `Today's ${today} menu:\n${formatMenuSuggestions(filtered)}`,
        intent: "today_menu",
        action_buttons: [{ label: "See the full weekly menu", to: "/menu" }],
        quick_chips: [],
      };
    } else if (/(jain|no onion|no garlic|vegetarian|pure veg|non.?veg|protein|fitness|gym)/.test(text)) {
      const diet: DietaryFilter = text.includes("jain") || text.includes("onion") || text.includes("garlic")
        ? "jain"
        : text.includes("protein") || text.includes("fitness") || text.includes("gym")
          ? "fitness"
          : text.includes("non") || text.includes("chicken") || text.includes("egg")
            ? "non_veg"
            : "veg";
      const matches = catalog.menuItems.filter((item) => item.dietary_type === diet);
      reply = {
        reply: `${diet === "jain" ? "Jain meals" : diet === "fitness" ? "High-protein meals" : diet === "non_veg" ? "Non-vegetarian meals" : "Vegetarian meals"}:\n${formatMenuSuggestions(matches)}`,
        intent: "dietary_query",
        action_buttons: [{ label: "Filter the menu", to: "/menu" }],
        quick_chips: [],
      };
    } else if (/(plan|subscription|weekly|monthly|price|pricing|cost|rate)/.test(text)) {
      const plansText = catalog.mealPlans
        .map((plan) => `${plan.name}: ₹${Math.round(Number(plan.price_per_meal))}/meal; weekly ₹${Math.round(Number(plan.weekly_price))}; monthly ₹${Math.round(Number(plan.monthly_price))} (${plan.savings_pct}% savings).`)
        .join("\n");
      reply = {
        reply: `Meal plans:\n${plansText}\n\nWeekly plans include 6 meals; monthly plans include 26. You can choose lunch, dinner, or both.`,
        intent: "plans_query",
        action_buttons: [{ label: "Compare all plans", to: "/plans" }],
        quick_chips: [],
      };
    } else if (/(track|status|where is my order|order number)/.test(text)) {
      reply = {
        reply: "For privacy, TiffinHub asks for both your order number and the phone number used at checkout before showing delivery details.",
        intent: "order_tracking_prompt",
        action_buttons: [{ label: "Open order tracking", to: "/track" }],
        quick_chips: [],
      };
    } else if (/(ngo|donat|transfer|waste|shelter|orphanage|share meal)/.test(text)) {
      reply = {
        reply: `You can transfer a subscription meal or sponsor meals for a Nagpur partner. ${catalog.ngoPartners.length} partners are currently listed.`,
        intent: "ngo_donation",
        action_buttons: [{ label: "Open the meal sharing hub", to: "/donate" }],
        quick_chips: [],
      };
    } else if (/(pause|skip|resume|vacation|holiday)/.test(text)) {
      reply = {
        reply: "To pause or resume a meal, look up your subscription using its number and the registered phone. Each paused date extends the end date by one day.",
        intent: "pause_policy",
        action_buttons: [{ label: "Manage your subscription", to: "/profile" }],
        quick_chips: [],
      };
    } else if (/(area|location|deliver|pincode|where|timing|time slot)/.test(text)) {
      reply = {
        reply: `Nagpur delivery areas: ${SERVICEABLE_AREAS.join(", ")}.\nLunch: ${MEAL_SLOT_TIMES.lunch}.\nDinner: ${MEAL_SLOT_TIMES.dinner}.`,
        intent: "delivery_info",
        action_buttons: [{ label: "Browse meals", to: "/menu" }],
        quick_chips: [],
      };
    } else if (/(contact|phone|whatsapp|call|support|help)/.test(text)) {
      reply = {
        reply: "TiffinHub phone and WhatsApp support: +91 98765 43210. You can also send a message through the contact page.",
        intent: "contact_support",
        action_buttons: [{ label: "Contact TiffinHub", to: "/contact" }],
        quick_chips: [],
      };
    }

    const finalReply = reply ?? {
      reply: (await askGemini(data.message, catalog.menuItems, catalog.mealPlans)) ??
        "I can help with the current menu, meal plans, delivery areas, subscriptions, and meal sharing. What would you like to know?",
      intent: "general",
      action_buttons: [{ label: "Browse the menu", to: "/menu" }, { label: "View plans", to: "/plans" }],
      quick_chips: [],
    };

    if (data.message) {
      const service = await serviceClient();
      const sessionId = data.session_id || makeReference("TF");
      const { error } = await service.from("chat_messages").insert([
        { session_id: sessionId, sender: "user", message: data.message, intent: finalReply.intent },
        { session_id: sessionId, sender: "bot", message: finalReply.reply, intent: finalReply.intent },
      ]);
      if (error) console.warn("Could not save the TiffinBot conversation.");
    }

    return finalReply;
  });

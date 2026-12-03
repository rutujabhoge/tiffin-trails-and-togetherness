export const MENU_DAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

export const SERVICEABLE_AREAS = [
  "Dharampeth",
  "Sitabuldi",
  "Sadar",
  "Civil Lines",
  "Ramdaspeth",
  "Pratap Nagar",
  "Bajaj Nagar",
  "Dhantoli",
  "Manish Nagar",
  "MIHAN",
] as const;

export const MEAL_SLOT_TIMES = {
  lunch: "12:00 PM – 1:30 PM",
  dinner: "7:30 PM – 9:00 PM",
} as const;

export type MenuDay = (typeof MENU_DAYS)[number];
export type ServiceableArea = (typeof SERVICEABLE_AREAS)[number];
export type MealSlot = keyof typeof MEAL_SLOT_TIMES;
export type MealFilter = "all" | MealSlot;
export type DietaryFilter = "all" | "veg" | "jain" | "fitness" | "non_veg";

export function getTodayInIndia(): MenuDay {
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
  })
    .format(new Date())
    .toLowerCase();

  return MENU_DAYS.find((day) => day === weekday) ?? "monday";
}

export function getDateInIndia(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  if (!year || !month || !day) return new Date().toISOString().slice(0, 10);
  return `${year}-${month}-${day}`;
}

export function getServiceableArea(value: string): ServiceableArea | undefined {
  return SERVICEABLE_AREAS.find((area) => area === value);
}

export function addDaysToDate(dateValue: string, days: number): string {
  const date = new Date(`${dateValue}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return dateValue;
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function deliveryFeeForSubtotal(subtotal: number): number {
  return subtotal >= 300 ? 0 : 30;
}

export function subscriptionMealCount(
  duration: "weekly" | "monthly",
  mealSlot: "lunch" | "dinner" | "both",
): number {
  const meals = duration === "weekly" ? 6 : 26;
  return meals * (mealSlot === "both" ? 2 : 1);
}

export function formatRupees(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function prettyLabel(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
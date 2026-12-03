import { queryOptions } from "@tanstack/react-query";
import {
  getAdminDashboard,
  getAdminDonations,
  getAdminMenu,
  getAdminOrders,
  getAdminSubscriptions,
} from "@/lib/tiffinhub-admin.functions";
import {
  getCustomerPortalData,
  getDonationHubData,
  getLandingData,
  getMenuData,
  getPlansData,
  trackOrder,
} from "@/lib/tiffinhub.functions";
import type { DietaryFilter, MealFilter, MenuDay } from "@/lib/tiffinhub-logic";
import type { CustomerPortalData } from "@/lib/tiffinhub.types";

export const landingQueryOptions = () =>
  queryOptions({
    queryKey: ["tiffinhub", "landing"],
    queryFn: () => getLandingData(),
  });

export const menuQueryOptions = (day: MenuDay, meal: MealFilter, diet: DietaryFilter) =>
  queryOptions({
    queryKey: ["tiffinhub", "menu", day, meal, diet],
    queryFn: () => getMenuData({ data: { day, meal, diet } }),
  });

export const plansQueryOptions = () =>
  queryOptions({
    queryKey: ["tiffinhub", "plans"],
    queryFn: () => getPlansData(),
  });

export const donationHubQueryOptions = () =>
  queryOptions({
    queryKey: ["tiffinhub", "donations", "public"],
    queryFn: () => getDonationHubData(),
  });

export const trackingQueryOptions = (orderNumber: string | undefined, phone: string | undefined) =>
  queryOptions({
    queryKey: ["tiffinhub", "tracking", orderNumber ?? "", phone ?? ""],
    queryFn: () =>
      orderNumber && phone
        ? trackOrder({ data: { order_number: orderNumber, customer_phone: phone } })
        : Promise.resolve(null),
  });

export const customerPortalQueryOptions = (
  subscriptionNumber: string | undefined,
  phone: string | undefined,
) =>
  queryOptions<CustomerPortalData>({
    queryKey: ["tiffinhub", "portal", subscriptionNumber ?? "", phone ?? ""],
    queryFn: async (): Promise<CustomerPortalData> => {
      if (!subscriptionNumber || !phone) return { subscription: null, orders: [], donations: [] };
      return getCustomerPortalData({ data: { subscription_number: subscriptionNumber, customer_phone: phone } });
    },
  });

export const adminDashboardQueryOptions = () =>
  queryOptions({
    queryKey: ["tiffinhub", "admin", "dashboard"],
    queryFn: () => getAdminDashboard(),
  });

export const adminOrdersQueryOptions = (status: "all" | "placed" | "cooking" | "out_for_delivery" | "delivered" | "cancelled") =>
  queryOptions({
    queryKey: ["tiffinhub", "admin", "orders", status],
    queryFn: () => getAdminOrders({ data: { status } }),
  });

export const adminMenuQueryOptions = (day: "all" | MenuDay) =>
  queryOptions({
    queryKey: ["tiffinhub", "admin", "menu", day],
    queryFn: () => getAdminMenu({ data: { day } }),
  });

export const adminSubscriptionsQueryOptions = () =>
  queryOptions({
    queryKey: ["tiffinhub", "admin", "subscriptions"],
    queryFn: () => getAdminSubscriptions(),
  });

export const adminDonationsQueryOptions = (status: "all" | "scheduled" | "picked_up" | "delivered_to_ngo") =>
  queryOptions({
    queryKey: ["tiffinhub", "admin", "donations", status],
    queryFn: () => getAdminDonations({ data: { status } }),
  });
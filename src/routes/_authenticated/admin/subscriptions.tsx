import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { AdminFrame } from "@/components/tiffinhub/admin-frame";
import { RouteError, RouteNotFound } from "@/components/tiffinhub/route-status";
import { formatRupees, prettyLabel } from "@/lib/tiffinhub-logic";
import { adminSubscriptionsQueryOptions } from "@/lib/tiffinhub.queries";
import { tiffinPageHead } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/admin/subscriptions")({
  loader: ({ context }) => context.queryClient.ensureQueryData(adminSubscriptionsQueryOptions()),
  head: () => tiffinPageHead("Kitchen Subscribers | TiffinHub", "Review active, paused, and completed TiffinHub meal subscriptions."),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: AdminSubscriptionsRoute,
});

function AdminSubscriptionsRoute() {
  const { data } = useSuspenseQuery(adminSubscriptionsQueryOptions());
  const [filter, setFilter] = useState("");
  const subscriptions = useMemo(() => {
    const term = filter.trim().toLowerCase();
    if (!term) return data;
    return data.filter((subscription) => `${subscription.subscription_number} ${subscription.customer_name} ${subscription.customer_phone} ${subscription.delivery_area}`.toLowerCase().includes(term));
  }, [data, filter]);

  return (
    <AdminFrame active="/admin/subscriptions" title="Subscriber dispatch" description="Review meal plans, delivery locations, pause dates, and progress.">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase text-forest">Recurring meals</p><h2 className="mt-1 font-serif text-xl">{subscriptions.length} subscriptions</h2></div>
        <Input aria-label="Search subscribers" placeholder="Search name, phone, or reference" value={filter} onChange={(event) => setFilter(event.target.value)} className="max-w-sm" />
      </div>
      <div className="mt-5 overflow-x-auto rounded-md border border-border bg-card">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-muted/50 text-xs uppercase text-muted-foreground"><tr><th className="px-4 py-3">Reference</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Plan</th><th className="px-4 py-3">Delivery</th><th className="px-4 py-3">Meals</th><th className="px-4 py-3">Schedule</th></tr></thead>
          <tbody className="divide-y divide-border">
            {subscriptions.map((subscription) => {
              const progress = subscription.total_meals > 0 ? Math.min(100, (subscription.meals_delivered / subscription.total_meals) * 100) : 0;
              return (
                <tr key={subscription.id} className="align-top">
                  <td className="px-4 py-4 font-semibold">{subscription.subscription_number}<span className="block text-xs font-normal text-muted-foreground">{prettyLabel(subscription.status)}</span></td>
                  <td className="px-4 py-4">{subscription.customer_name}<span className="block text-xs text-muted-foreground">{subscription.customer_phone}</span></td>
                  <td className="px-4 py-4">{subscription.plan?.name ?? "Meal plan"}<span className="block text-xs text-muted-foreground">{prettyLabel(subscription.duration)} · {prettyLabel(subscription.meal_slot)}</span></td>
                  <td className="px-4 py-4">{subscription.delivery_area}<span className="block max-w-52 text-xs text-muted-foreground">{subscription.delivery_address}</span>{subscription.dietary_notes && <span className="mt-1 block max-w-52 text-xs text-terracotta">{subscription.dietary_notes}</span>}</td>
                  <td className="px-4 py-4"><span className="tabular-nums">{subscription.meals_delivered}/{subscription.total_meals}</span><Progress value={progress} className="mt-2 w-28" aria-label={`${Math.round(progress)} percent delivered`} /></td>
                  <td className="px-4 py-4"><span className="text-xs text-muted-foreground">Until {subscription.end_date ?? "ongoing"}</span>{subscription.paused_dates.length > 0 && <span className="mt-1 block max-w-44 text-xs text-terracotta">Paused: {subscription.paused_dates.join(", ")}</span>}</td>
                </tr>
              );
            })}
            {subscriptions.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">No subscriptions match this search.</td></tr>}
          </tbody>
        </table>
      </div>
    </AdminFrame>
  );
}
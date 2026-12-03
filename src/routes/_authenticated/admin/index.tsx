import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ClipboardList, HandHeart, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AdminFrame } from "@/components/tiffinhub/admin-frame";
import { RouteError, RouteNotFound } from "@/components/tiffinhub/route-status";
import { formatRupees, prettyLabel } from "@/lib/tiffinhub-logic";
import { adminDashboardQueryOptions } from "@/lib/tiffinhub.queries";
import { updateAdminContactStatus, updateAdminOrderStatus } from "@/lib/tiffinhub-admin.functions";
import { tiffinPageHead } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/admin/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(adminDashboardQueryOptions()),
  head: () => tiffinPageHead("Kitchen Dashboard | TiffinHub", "Review TiffinHub orders, kitchen queue, subscriptions, revenue, and meal sharing."),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: AdminDashboardRoute,
});

function AdminDashboardRoute() {
  const { data } = useSuspenseQuery(adminDashboardQueryOptions());
  const queryClient = useQueryClient();
  const setOrderStatus = useServerFn(updateAdminOrderStatus);
  const setContactStatus = useServerFn(updateAdminContactStatus);

  async function changeOrderStatus(id: number, status: string) {
    if (status !== "placed" && status !== "cooking" && status !== "out_for_delivery" && status !== "delivered" && status !== "cancelled") return;
    await setOrderStatus({ data: { id, status } });
    await queryClient.invalidateQueries({ queryKey: ["tiffinhub", "admin"] });
  }

  async function changeContactStatus(id: number, status: string) {
    if (status !== "new" && status !== "replied" && status !== "closed") return;
    await setContactStatus({ data: { id, status } });
    await queryClient.invalidateQueries({ queryKey: ["tiffinhub", "admin", "dashboard"] });
  }

  return (
    <AdminFrame active="/admin" title="Kitchen overview" description="Orders, delivery queues, subscriptions, and community meal sharing.">
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Revenue", value: formatRupees(data.revenue), note: "Recorded orders" },
          { label: "Orders", value: String(data.totalOrders), note: `${data.todayOrders} scheduled today` },
          { label: "Kitchen queue", value: String(data.kitchenQueue), note: `${data.outForDelivery} on the way` },
          { label: "Active plans", value: String(data.activeSubscriptions), note: "Current subscribers" },
        ].map((metric) => (
          <div key={metric.label} className="border-t-2 border-primary py-3">
            <p className="text-xs font-semibold uppercase text-muted-foreground">{metric.label}</p>
            <p className="mt-1 font-serif text-3xl tabular-nums">{metric.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{metric.note}</p>
          </div>
        ))}
      </div>

      <section className="mt-9 rounded-md border border-border bg-card">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border p-4 sm:p-5">
          <div><p className="text-xs font-semibold uppercase text-forest">Dispatch</p><h2 className="mt-1 font-serif text-xl">Recent orders</h2></div>
          <Button size="sm" variant="outline" asChild><Link to="/admin/orders">All orders</Link></Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-muted/50 text-xs uppercase text-muted-foreground"><tr><th className="px-4 py-3">Reference</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Area · slot</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Status</th></tr></thead>
            <tbody className="divide-y divide-border">
              {data.recentOrders.map((order) => (
                <tr key={order.id}>
                  <td className="px-4 py-3 font-semibold">{order.order_number}<span className="block text-xs font-normal text-muted-foreground">{order.delivery_date}</span></td>
                  <td className="px-4 py-3">{order.customer_name}<span className="block text-xs text-muted-foreground">{order.customer_phone}</span></td>
                  <td className="px-4 py-3">{order.delivery_area}<span className="block text-xs text-muted-foreground">{prettyLabel(order.delivery_slot)}</span></td>
                  <td className="px-4 py-3">{formatRupees(Number(order.total_amount))}</td>
                  <td className="px-4 py-3"><Select value={order.status} onValueChange={(status) => void changeOrderStatus(order.id, status)}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="placed">Placed</SelectItem><SelectItem value="cooking">Cooking</SelectItem><SelectItem value="out_for_delivery">Out for delivery</SelectItem><SelectItem value="delivered">Delivered</SelectItem><SelectItem value="cancelled">Cancelled</SelectItem></SelectContent></Select></td>
                </tr>
              ))}
              {data.recentOrders.length === 0 && <tr><td className="px-4 py-8 text-center text-muted-foreground" colSpan={5}>No orders yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-9 grid gap-8 lg:grid-cols-2">
        <div className="border-t border-border pt-4">
          <div className="flex items-center gap-2"><HandHeart className="h-4 w-4 text-forest" /><h2 className="font-serif text-xl">Community meals</h2></div>
          <p className="mt-2 text-sm text-muted-foreground">{data.mealsShared} meals shared · {data.scheduledDonations} awaiting delivery to a partner</p>
          <Button className="mt-4" variant="outline" size="sm" asChild><Link to="/admin/donations">Manage meal sharing</Link></Button>
        </div>
        <div className="border-t border-border pt-4">
          <div className="flex items-center gap-2"><Utensils className="h-4 w-4 text-primary" /><h2 className="font-serif text-xl">Menu availability</h2></div>
          <p className="mt-2 text-sm text-muted-foreground">Keep the public menu current as the kitchen sells out or adds a dish.</p>
          <Button className="mt-4" variant="outline" size="sm" asChild><Link to="/admin/menu">Open menu editor</Link></Button>
        </div>
      </section>

      <section className="mt-9 border-t border-border pt-5">
        <div className="flex items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase text-forest">Customer care</p><h2 className="mt-1 font-serif text-xl">Recent messages</h2></div><ClipboardList className="h-5 w-5 text-muted-foreground" /></div>
        {data.recentMessages.length ? (
          <div className="mt-4 divide-y divide-border">
            {data.recentMessages.map((message) => (
              <article key={message.id} className="flex flex-wrap items-start justify-between gap-4 py-4">
                <div className="max-w-2xl"><p className="font-semibold">{message.name} <span className="font-normal text-muted-foreground">· {message.contact}</span></p><p className="mt-1 text-sm leading-6 text-muted-foreground">{message.message}</p></div>
                <Select value={message.status} onValueChange={(status) => void changeContactStatus(message.id, status)}><SelectTrigger className="w-32"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="new">New</SelectItem><SelectItem value="replied">Replied</SelectItem><SelectItem value="closed">Closed</SelectItem></SelectContent></Select>
              </article>
            ))}
          </div>
        ) : <p className="mt-3 text-sm text-muted-foreground">No messages have been received.</p>}
      </section>
    </AdminFrame>
  );
}
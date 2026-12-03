import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AdminFrame } from "@/components/tiffinhub/admin-frame";
import { RouteError, RouteNotFound } from "@/components/tiffinhub/route-status";
import { formatRupees, prettyLabel } from "@/lib/tiffinhub-logic";
import { adminOrdersQueryOptions } from "@/lib/tiffinhub.queries";
import { updateAdminOrderStatus } from "@/lib/tiffinhub-admin.functions";
import { tiffinPageHead } from "@/lib/seo";

const ORDER_STATUSES = ["placed", "cooking", "out_for_delivery", "delivered", "cancelled"] as const;
type OrderStatus = (typeof ORDER_STATUSES)[number];
type OrderFilter = "all" | OrderStatus;

export const Route = createFileRoute("/_authenticated/admin/orders")({
  validateSearch: (search: Record<string, unknown>): { status?: OrderStatus } => {
    const status = ORDER_STATUSES.find((candidate) => candidate === search["status"]);
    return status ? { status } : {};
  },
  loaderDeps: ({ search }): { status: OrderFilter } => ({ status: search.status ?? "all" }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(adminOrdersQueryOptions(deps.status)),
  head: () => tiffinPageHead("Kitchen Orders | TiffinHub", "Filter TiffinHub customer orders and update kitchen and delivery statuses."),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: AdminOrdersRoute,
});

function AdminOrdersRoute() {
  const search = Route.useSearch();
  const status = search.status ?? "all";
  const { data: orders } = useSuspenseQuery(adminOrdersQueryOptions(status));
  const updateStatus = useServerFn(updateAdminOrderStatus);
  const queryClient = useQueryClient();

  async function updateOrder(id: number, value: string) {
    const status = ORDER_STATUSES.find((candidate) => candidate === value);
    if (!status) return;
    try {
      await updateStatus({ data: { id, status } });
      await queryClient.invalidateQueries({ queryKey: ["tiffinhub", "admin", "orders"] });
      await queryClient.invalidateQueries({ queryKey: ["tiffinhub", "admin", "dashboard"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn’t update order status.");
    }
  }

  return (
    <AdminFrame active="/admin/orders" title="Order dispatch" description="Review delivery details and move orders through the kitchen queue.">
      <div className="mb-5 flex flex-wrap gap-2">
        {(["all", ...ORDER_STATUSES] as const).map((value) => (
          <Button key={value} size="sm" variant={status === value ? "default" : "outline"} asChild>
            <Link to="/admin/orders" search={value === "all" ? {} : { status: value }}>{value === "all" ? "All orders" : prettyLabel(value)}</Link>
          </Button>
        ))}
      </div>
      <div className="overflow-x-auto rounded-md border border-border bg-card">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead className="bg-muted/60 text-xs uppercase text-muted-foreground"><tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Delivery</th><th className="px-4 py-3">Items</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody className="divide-y divide-border">
            {orders.map((order) => (
              <tr key={order.id} className="align-top">
                <td className="px-4 py-4 font-semibold">{order.order_number}<span className="block text-xs font-normal text-muted-foreground">{order.delivery_date}</span></td>
                <td className="px-4 py-4">{order.customer_name}<span className="block text-xs text-muted-foreground">{order.customer_phone}</span></td>
                <td className="px-4 py-4">{order.delivery_area}<span className="block text-xs text-muted-foreground">{prettyLabel(order.delivery_slot)}</span><p className="mt-1 max-w-48 text-xs text-muted-foreground">{order.delivery_address}</p></td>
                <td className="px-4 py-4">{order.items.map((item) => <p key={item.id} className="text-xs">{item.item_name} × {item.quantity}</p>)}</td>
                <td className="px-4 py-4">{formatRupees(Number(order.total_amount))}<span className="block text-xs text-muted-foreground">{prettyLabel(order.payment_method)} · {order.payment_status}</span></td>
                <td className="px-4 py-4"><Select value={order.status} onValueChange={(value) => void updateOrder(order.id, value)}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="placed">Placed</SelectItem><SelectItem value="cooking">Cooking</SelectItem><SelectItem value="out_for_delivery">Out for delivery</SelectItem><SelectItem value="delivered">Delivered</SelectItem><SelectItem value="cancelled">Cancelled</SelectItem></SelectContent></Select></td>
              </tr>
            ))}
            {orders.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">No orders match this status.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="mt-5"><Button variant="ghost" size="sm" asChild><Link to="/menu">Open customer menu <ArrowRight /></Link></Button></div>
    </AdminFrame>
  );
}
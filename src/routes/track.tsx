import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, CookingPot, PackageCheck, Truck } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageIntro } from "@/components/tiffinhub/page-intro";
import { RouteError, RouteNotFound } from "@/components/tiffinhub/route-status";
import { formatRupees, prettyLabel } from "@/lib/tiffinhub-logic";
import { trackOrder } from "@/lib/tiffinhub.functions";
import type { Order, OrderItem } from "@/lib/tiffinhub.types";
import { tiffinPageHead } from "@/lib/seo";

export const Route = createFileRoute("/track")({
  head: () => tiffinPageHead("Track an Order | TiffinHub", "Check the latest kitchen and delivery status of a TiffinHub order."),
  component: TrackRoute,
});

function TrackRoute() {
  const lookup = useServerFn(trackOrder);
  const [busy, setBusy] = useState(false);
  const [order, setOrder] = useState<(Order & { items: OrderItem[] }) | null | undefined>(undefined);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const result = await lookup({
        data: {
          order_number: String(formData.get("order_number") ?? "").trim(),
          customer_phone: String(formData.get("customer_phone") ?? "").trim(),
        },
      });
      setOrder(result);
      if (!result) toast.error("No order matched that reference and phone number.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "We couldn’t look up that order.");
    } finally {
      setBusy(false);
    }
  }

  const steps = [
    { key: "placed", label: "Placed", icon: Check },
    { key: "cooking", label: "Cooking", icon: CookingPot },
    { key: "out_for_delivery", label: "On the way", icon: Truck },
    { key: "delivered", label: "Delivered", icon: PackageCheck },
  ];
  const progress = order ? steps.findIndex((step) => step.key === order.status) : -1;

  return (
    <>
      <section className="border-b border-border bg-muted/40">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
          <PageIntro eyebrow="Delivery updates" title="Track your dabba" description="Enter your order reference and the phone number used at checkout. Both are required before delivery details are shown." />
        </div>
      </section>
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <form onSubmit={(event) => void handleSubmit(event)} className="grid gap-4 border-b border-border pb-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div className="space-y-2"><Label htmlFor="order-reference">Order reference</Label><Input id="order-reference" name="order_number" placeholder="TF-…" required maxLength={30} /></div>
          <div className="space-y-2"><Label htmlFor="tracking-phone">Checkout phone number</Label><Input id="tracking-phone" name="customer_phone" type="tel" autoComplete="tel" required minLength={8} maxLength={20} /></div>
          <Button type="submit" disabled={busy}>{busy ? "Checking…" : "Track order"}</Button>
        </form>

        {order ? (
          <article className="mt-8 rounded-md border border-border bg-card">
            <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border p-5 sm:p-6">
              <div>
                <p className="text-xs font-semibold uppercase text-forest">Order {order.order_number}</p>
                <h2 className="mt-1 font-serif text-2xl">{order.customer_name}’s tiffin</h2>
                <p className="mt-1 text-sm text-muted-foreground">{prettyLabel(order.delivery_slot)} · {order.delivery_date}</p>
              </div>
              <div className="text-right">
                <Badge variant={order.payment_status === "paid" ? "secondary" : "outline"}>{order.payment_status === "paid" ? "Paid" : "Pay on delivery"}</Badge>
                <p className="mt-2 font-serif text-2xl">{formatRupees(Number(order.total_amount))}</p>
              </div>
            </header>
            {order.status === "cancelled" ? (
              <div className="border-b border-border p-5 text-sm text-terracotta">This order was cancelled. Contact the kitchen if you need help.</div>
            ) : (
              <div className="grid grid-cols-4 gap-2 border-b border-border px-3 py-6 sm:px-6">
                {steps.map((step, index) => {
                  const Icon = step.icon;
                  const complete = index <= progress;
                  return (
                    <div key={step.key} className="flex flex-col items-center text-center">
                      <span className={`grid h-9 w-9 place-items-center rounded-full ${complete ? "bg-forest text-forest-foreground" : "bg-muted text-muted-foreground"}`}><Icon className="h-4 w-4" /></span>
                      <span className={`mt-2 text-[11px] font-semibold sm:text-sm ${complete ? "text-foreground" : "text-muted-foreground"}`}>{step.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="grid gap-6 p-5 sm:grid-cols-2 sm:p-6">
              <div>
                <h3 className="text-xs font-semibold uppercase text-muted-foreground">Delivery details</h3>
                <div className="mt-3 space-y-1.5 text-sm">
                  <p>{order.delivery_area}{order.pincode ? ` · ${order.pincode}` : ""}</p>
                  <p className="text-muted-foreground">{order.delivery_address}</p>
                  {order.landmark && <p className="text-muted-foreground">Near {order.landmark}</p>}
                  {order.special_instructions && <p className="pt-1 text-muted-foreground">Note: {order.special_instructions}</p>}
                </div>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase text-muted-foreground">Items</h3>
                <div className="mt-3 divide-y divide-border">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex justify-between gap-3 py-2 text-sm">
                      <span>{item.item_name} × {item.quantity}</span>
                      <span className="shrink-0">{formatRupees(Number(item.total_price))}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </article>
        ) : order === null ? (
          <div className="mt-8 border-y border-border py-9 text-center">
            <h2 className="font-serif text-2xl">No order found</h2>
            <p className="mt-2 text-sm text-muted-foreground">Check both details and try again.</p>
          </div>
        ) : (
          <div className="mt-8 border-y border-border py-9 text-center">
            <PackageCheck className="mx-auto h-8 w-8 text-forest" />
            <h2 className="mt-3 font-serif text-2xl">Your kitchen updates are here</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">Order details stay private until both your reference and checkout phone match.</p>
          </div>
        )}
      </section>
    </>
  );
}
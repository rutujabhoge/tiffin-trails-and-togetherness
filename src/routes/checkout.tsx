import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Check, PackageCheck, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useCart } from "@/components/tiffinhub/cart-provider";
import { PageIntro } from "@/components/tiffinhub/page-intro";
import { RouteError, RouteNotFound } from "@/components/tiffinhub/route-status";
import { formatRupees, getDateInIndia, SERVICEABLE_AREAS, deliveryFeeForSubtotal, getServiceableArea, type ServiceableArea } from "@/lib/tiffinhub-logic";
import { createOrder, createSubscription } from "@/lib/tiffinhub.functions";
import { plansQueryOptions } from "@/lib/tiffinhub.queries";
import { tiffinPageHead } from "@/lib/seo";

export const Route = createFileRoute("/checkout")({
  validateSearch: (search: Record<string, unknown>) => {
    const planId = Number(search["planId"]);
    return Number.isInteger(planId) && planId > 0 ? { planId } : {};
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(plansQueryOptions()),
  head: () => tiffinPageHead("Checkout | TiffinHub", "Place a TiffinHub meal order or start a weekly or monthly Nagpur subscription."),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: CheckoutRoute,
});

function CheckoutRoute() {
  const { data: plans } = useSuspenseQuery(plansQueryOptions());
  const { items, subtotal, clearCart } = useCart();
  const { planId } = Route.useSearch();
  const plan = plans.find((candidate) => candidate.id === planId);
  const sendOrder = useServerFn(createOrder);
  const startSubscription = useServerFn(createSubscription);
  const [deliveryArea, setDeliveryArea] = useState<ServiceableArea | "">("");
  const [deliverySlot, setDeliverySlot] = useState<"lunch" | "dinner">("lunch");
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "upi">("cod");
  const [duration, setDuration] = useState<"weekly" | "monthly">("monthly");
  const [mealSlot, setMealSlot] = useState<"lunch" | "dinner" | "both">("lunch");
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState<{ kind: "order" | "subscription"; reference: string } | null>(null);
  const deliveryFee = deliveryFeeForSubtotal(subtotal);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!deliveryArea) {
      toast.error("Choose a Nagpur service area.");
      return;
    }
    const formData = new FormData(event.currentTarget);
    const value = (key: string) => String(formData.get(key) ?? "").trim();
    setBusy(true);
    try {
      if (plan) {
        const result = await startSubscription({
          data: {
            plan_id: plan.id,
            customer_name: value("customer_name"),
            customer_phone: value("customer_phone"),
            customer_email: value("customer_email"),
            delivery_area: deliveryArea,
            delivery_address: value("delivery_address"),
            duration,
            meal_slot: mealSlot,
            dietary_notes: value("dietary_notes"),
          },
        });
        setConfirmation({ kind: "subscription", reference: result.subscription_number });
        toast.success("Your subscription is ready.");
      } else {
        if (items.length === 0) {
          toast.error("Your cart is empty.");
          return;
        }
        const result = await sendOrder({
          data: {
            customer_name: value("customer_name"),
            customer_phone: value("customer_phone"),
            customer_email: value("customer_email"),
            delivery_address: value("delivery_address"),
            delivery_area: deliveryArea,
            pincode: value("pincode"),
            landmark: value("landmark"),
            delivery_slot: deliverySlot,
            delivery_date: value("delivery_date"),
            special_instructions: value("special_instructions"),
            payment_method: paymentMethod,
            items: items.map((item) => ({ id: item.id, quantity: item.quantity })),
          },
        });
        clearCart();
        setConfirmation({ kind: "order", reference: result.order_number });
        toast.success("Your tiffin order is in the kitchen queue.");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "We couldn’t complete that request.");
    } finally {
      setBusy(false);
    }
  }

  if (confirmation) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="border-y border-border py-10 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-secondary text-secondary-foreground"><Check /></span>
          <p className="mt-4 text-xs font-semibold uppercase text-forest">{confirmation.kind === "order" ? "Order received" : "Subscription started"}</p>
          <h1 className="mt-2 font-serif text-3xl">Your next tiffin is taking shape</h1>
          <p className="mt-3 text-sm text-muted-foreground">Keep this reference for your records.</p>
          <p className="mt-2 font-mono text-lg font-semibold">{confirmation.reference}</p>
          <p className="mx-auto mt-3 max-w-lg text-xs leading-5 text-muted-foreground">
            {confirmation.kind === "order" && paymentMethod === "upi" ? "UPI is simulated in this preview; no payment was collected." : "For customer privacy, tracking asks for both this reference and the phone number used at checkout."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild><Link to={confirmation.kind === "order" ? "/track" : "/profile"}>{confirmation.kind === "order" ? "Track an order" : "Manage a subscription"} <ArrowRight /></Link></Button>
            <Button variant="outline" asChild><Link to="/menu">Back to menu</Link></Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="border-b border-border bg-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <PageIntro eyebrow={plan ? "Meal subscription" : "Dabba checkout"} title={plan ? `Start ${plan.name}` : "Complete your tiffin order"} description="Tell us where to deliver and how to reach you." />
        </div>
      </section>
      {planId && !plan ? (
        <div className="mx-auto max-w-4xl px-4 py-12 text-center"><p className="text-muted-foreground">That meal plan isn’t available.</p><Button className="mt-4" asChild><Link to="/plans">View meal plans</Link></Button></div>
      ) : !plan && items.length === 0 ? (
        <div className="mx-auto max-w-4xl px-4 py-12 text-center">
          <ShoppingBag className="mx-auto h-9 w-9 text-muted-foreground" />
          <h2 className="mt-3 font-serif text-2xl">Your cart is empty</h2>
          <p className="mt-2 text-sm text-muted-foreground">Add a meal from the weekly menu to continue.</p>
          <Button className="mt-4" asChild><Link to="/menu">Browse menu</Link></Button>
        </div>
      ) : (
        <section className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.4fr_0.8fr] lg:px-8">
          <form onSubmit={(event) => void handleSubmit(event)} className="space-y-7">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="customer-name">Full name</Label><Input id="customer-name" name="customer_name" autoComplete="name" required minLength={2} maxLength={120} /></div>
              <div className="space-y-2"><Label htmlFor="customer-phone">Phone for delivery</Label><Input id="customer-phone" name="customer_phone" type="tel" autoComplete="tel" required minLength={8} maxLength={20} /></div>
              <div className="space-y-2"><Label htmlFor="customer-email">Email (optional)</Label><Input id="customer-email" name="customer_email" type="email" autoComplete="email" maxLength={120} /></div>
              <div className="space-y-2">
                <Label htmlFor="delivery-area">Nagpur service area</Label>
                <Select value={deliveryArea} onValueChange={(value) => { const area = getServiceableArea(value); if (area) setDeliveryArea(area); }}>
                  <SelectTrigger id="delivery-area"><SelectValue placeholder="Choose your area" /></SelectTrigger>
                  <SelectContent>{SERVICEABLE_AREAS.map((area) => <SelectItem key={area} value={area}>{area}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2 sm:col-span-2"><Label htmlFor="delivery-address">Delivery address</Label><Textarea id="delivery-address" name="delivery_address" autoComplete="street-address" required minLength={5} maxLength={500} rows={3} /></div>
              {!plan && <>
                <div className="space-y-2"><Label htmlFor="delivery-pincode">Pincode (optional)</Label><Input id="delivery-pincode" name="pincode" inputMode="numeric" maxLength={10} /></div>
                <div className="space-y-2"><Label htmlFor="delivery-landmark">Landmark (optional)</Label><Input id="delivery-landmark" name="landmark" maxLength={150} /></div>
                <div className="space-y-2">
                  <Label htmlFor="delivery-slot">Meal slot</Label>
                  <Select value={deliverySlot} onValueChange={(value) => { if (value === "lunch" || value === "dinner") setDeliverySlot(value); }}>
                    <SelectTrigger id="delivery-slot"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="lunch">Lunch · 12:00–1:30</SelectItem><SelectItem value="dinner">Dinner · 7:30–9:00</SelectItem></SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label htmlFor="delivery-date">Delivery date</Label><Input id="delivery-date" name="delivery_date" type="date" min={getDateInIndia()} defaultValue={getDateInIndia()} required /></div>
                <div className="space-y-2 sm:col-span-2"><Label htmlFor="special-instructions">Cooking or delivery notes (optional)</Label><Textarea id="special-instructions" name="special_instructions" maxLength={500} rows={2} placeholder="For example, spice level or a gate instruction" /></div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="payment-method">Payment mode</Label>
                  <Select value={paymentMethod} onValueChange={(value) => { if (value === "cod" || value === "upi") setPaymentMethod(value); }}>
                    <SelectTrigger id="payment-method"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="cod">Cash / pay on delivery</SelectItem><SelectItem value="upi">Simulated UPI · demo only</SelectItem></SelectContent>
                  </Select>
                  {paymentMethod === "upi" && <p className="text-xs text-muted-foreground">This preview does not collect money or connect to a payment provider.</p>}
                </div>
              </>}
              {plan && <>
                <div className="space-y-2">
                  <Label htmlFor="plan-duration">Plan duration</Label>
                  <Select value={duration} onValueChange={(value) => { if (value === "weekly" || value === "monthly") setDuration(value); }}>
                    <SelectTrigger id="plan-duration"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="weekly">Weekly · 6 days</SelectItem><SelectItem value="monthly">Monthly · 26 days</SelectItem></SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="plan-slot">Meal slot</Label>
                  <Select value={mealSlot} onValueChange={(value) => { if (value === "lunch" || value === "dinner" || value === "both") setMealSlot(value); }}>
                    <SelectTrigger id="plan-slot"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="lunch">Lunch only</SelectItem><SelectItem value="dinner">Dinner only</SelectItem><SelectItem value="both">Both meal slots</SelectItem></SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 sm:col-span-2"><Label htmlFor="dietary-notes">Dietary or spice notes (optional)</Label><Textarea id="dietary-notes" name="dietary_notes" maxLength={300} rows={2} placeholder="Less oil, medium spice, or other kitchen notes" /></div>
              </>}
            </div>
            <Button type="submit" size="lg" disabled={busy || (!plan && items.length === 0)}>{busy ? "Saving…" : plan ? "Start subscription" : "Place order"} <ArrowRight /></Button>
          </form>

          <aside className="h-fit border-t border-border pt-5 lg:sticky lg:top-24 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
            <p className="text-xs font-semibold uppercase text-forest">{plan ? "Plan summary" : "Order summary"}</p>
            {plan ? (
              <>
                <h2 className="mt-2 font-serif text-2xl">{plan.name}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{plan.tagline}</p>
                <div className="mt-5 space-y-3 border-y border-border py-4 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Per meal</span><span>{formatRupees(Number(plan.price_per_meal))}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Selected duration</span><span>{duration === "weekly" ? "6 meals" : "26 meals"}</span></div>
                  <div className="flex justify-between font-semibold"><span>Plan total</span><span>{formatRupees(Number(duration === "weekly" ? plan.weekly_price : plan.monthly_price) * (mealSlot === "both" ? 2 : 1))}</span></div>
                </div>
                <p className="mt-3 text-xs leading-5 text-muted-foreground">Delivery is included. Each selected pause date adds one day to the end date.</p>
              </>
            ) : (
              <>
                <div className="mt-4 space-y-3">
                  {items.map((item) => <div key={item.id} className="flex justify-between gap-4 text-sm"><span className="min-w-0 text-muted-foreground">{item.name} × {item.quantity}</span><span className="shrink-0">{formatRupees(item.price * item.quantity)}</span></div>)}
                </div>
                <div className="mt-5 space-y-2 border-y border-border py-4 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatRupees(subtotal)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Delivery · free at ₹300</span><span>{deliveryFee === 0 ? "Free" : formatRupees(deliveryFee)}</span></div>
                  <div className="flex justify-between pt-2 font-semibold"><span>Total</span><span>{formatRupees(subtotal + deliveryFee)}</span></div>
                </div>
              </>
            )}
          </aside>
        </section>
      )}
    </>
  );
}
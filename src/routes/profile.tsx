import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CalendarClock, HeartHandshake, PackageCheck, Pause, Play } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageIntro } from "@/components/tiffinhub/page-intro";
import { RouteError, RouteNotFound } from "@/components/tiffinhub/route-status";
import { donationHubQueryOptions } from "@/lib/tiffinhub.queries";
import { donateSubscriptionMeal, getCustomerPortalData, pauseSubscriptionDate, resumeSubscriptionDate } from "@/lib/tiffinhub.functions";
import { formatRupees, getDateInIndia, prettyLabel } from "@/lib/tiffinhub-logic";
import type { CustomerPortalData } from "@/lib/tiffinhub.types";
import { tiffinPageHead } from "@/lib/seo";

export const Route = createFileRoute("/profile")({
  loader: ({ context }) => context.queryClient.ensureQueryData(donationHubQueryOptions()),
  head: () => tiffinPageHead("My Dabba | TiffinHub", "Manage a TiffinHub subscription, pause delivery dates, and transfer meals to a Nagpur partner."),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: ProfileRoute,
});

function ProfileRoute() {
  const { data: hub } = useSuspenseQuery(donationHubQueryOptions());
  const getPortal = useServerFn(getCustomerPortalData);
  const pauseDateFn = useServerFn(pauseSubscriptionDate);
  const resumeDateFn = useServerFn(resumeSubscriptionDate);
  const donateMealFn = useServerFn(donateSubscriptionMeal);
  const [phone, setPhone] = useState("");
  const [subscriptionNumber, setSubscriptionNumber] = useState("");
  const [portal, setPortal] = useState<CustomerPortalData | null>(null);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [pauseDate, setPauseDate] = useState(getDateInIndia());
  const [donateDate, setDonateDate] = useState(getDateInIndia());
  const [ngoId, setNgoId] = useState("");

  async function loadPortal(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setLookupBusy(true);
    try {
      const result = await getPortal({ data: { subscription_number: subscriptionNumber.trim(), customer_phone: phone.trim() } });
      setPortal(result);
      if (!result.subscription) toast.error("No subscription matched those details.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "We couldn’t look up that subscription.");
    } finally {
      setLookupBusy(false);
    }
  }

  async function pauseDateForSubscription() {
    if (!portal?.subscription || !pauseDate) return;
    setActionBusy(true);
    try {
      await pauseDateFn({ data: { subscription_number: portal.subscription.subscription_number, customer_phone: phone.trim(), pause_date: pauseDate } });
      toast.success("Delivery paused for that date.");
      await loadPortal();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn’t pause that date.");
    } finally {
      setActionBusy(false);
    }
  }

  async function resumeDateForSubscription(date: string) {
    if (!portal?.subscription) return;
    setActionBusy(true);
    try {
      await resumeDateFn({ data: { subscription_number: portal.subscription.subscription_number, customer_phone: phone.trim(), resume_date: date } });
      toast.success("Delivery resumed for that date.");
      await loadPortal();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn’t resume that date.");
    } finally {
      setActionBusy(false);
    }
  }

  async function transferMeal() {
    if (!portal?.subscription || !ngoId || !donateDate) return;
    setActionBusy(true);
    try {
      const result = await donateMealFn({
        data: {
          subscription_number: portal.subscription.subscription_number,
          customer_phone: phone.trim(),
          ngo_id: Number(ngoId),
          donate_date: donateDate,
        },
      });
      toast.success(`Meal transferred to ${result.ngo_name}.`);
      await loadPortal();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn’t transfer that meal.");
    } finally {
      setActionBusy(false);
    }
  }

  const subscription = portal?.subscription;
  const plan = subscription?.plan;
  const progress = subscription && subscription.total_meals > 0
    ? Math.min(100, (subscription.meals_delivered / subscription.total_meals) * 100)
    : 0;

  return (
    <>
      <section className="border-b border-border bg-muted/40">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <PageIntro eyebrow="Customer portal" title="Manage your dabba" description="Look up a subscription with its reference and registered phone number. Your details stay private until both match." />
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <form onSubmit={(event) => void loadPortal(event)} className="grid gap-4 border-b border-border pb-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div className="space-y-2"><Label htmlFor="portal-subscription">Subscription reference</Label><Input id="portal-subscription" value={subscriptionNumber} onChange={(event) => setSubscriptionNumber(event.target.value)} placeholder="SUB-…" required maxLength={30} /></div>
          <div className="space-y-2"><Label htmlFor="portal-phone">Registered phone</Label><Input id="portal-phone" type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} required minLength={8} maxLength={20} /></div>
          <Button type="submit" disabled={lookupBusy}>{lookupBusy ? "Checking…" : "Look up subscription"}</Button>
        </form>

        {subscription && (
          <div className="mt-8 space-y-8">
            <section className="rounded-md border border-border bg-card p-5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase text-forest">{subscription.subscription_number}</p>
                  <h2 className="mt-1 font-serif text-2xl">{plan?.name ?? "Meal plan"}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{prettyLabel(subscription.meal_slot)} · {prettyLabel(subscription.duration)}</p>
                </div>
                <span className="rounded-sm bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground">{prettyLabel(subscription.status)}</span>
              </div>
              <div className="mt-5">
                <div className="mb-2 flex flex-wrap justify-between gap-2 text-sm"><span>{subscription.meals_delivered} of {subscription.total_meals} meals delivered</span><span className="text-muted-foreground">Valid until {subscription.end_date ?? "ongoing"}</span></div>
                <Progress value={progress} aria-label={`${Math.round(progress)} percent of subscription meals delivered`} />
              </div>
              <div className="mt-5 grid gap-2 text-sm sm:grid-cols-2">
                <p><span className="text-muted-foreground">Delivery area:</span> {subscription.delivery_area}</p>
                <p><span className="text-muted-foreground">Address:</span> {subscription.delivery_address}</p>
                {subscription.dietary_notes && <p className="sm:col-span-2"><span className="text-muted-foreground">Kitchen notes:</span> {subscription.dietary_notes}</p>}
              </div>
            </section>

            <section className="grid gap-8 md:grid-cols-2">
              <div className="border-t-2 border-primary pt-4">
                <div className="flex items-center gap-2"><CalendarClock className="h-5 w-5 text-primary" /><h2 className="font-serif text-xl">Pause a delivery date</h2></div>
                <p className="mt-2 text-sm text-muted-foreground">Each paused date extends your subscription by one day.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Input type="date" value={pauseDate} min={getDateInIndia()} onChange={(event) => setPauseDate(event.target.value)} className="max-w-52" aria-label="Date to pause" />
                  <Button onClick={() => void pauseDateForSubscription()} disabled={actionBusy || !pauseDate}><Pause /> Pause date</Button>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {subscription.paused_dates.length ? subscription.paused_dates.map((date) => (
                    <span key={date} className="inline-flex items-center gap-2 rounded-sm bg-muted px-2.5 py-1 text-xs">{date}<Button size="sm" variant="ghost" className="h-6 px-2" disabled={actionBusy} onClick={() => void resumeDateForSubscription(date)}><Play /> Resume</Button></span>
                  )) : <p className="text-xs text-muted-foreground">No paused dates.</p>}
                </div>
              </div>

              <div className="border-t-2 border-forest pt-4">
                <div className="flex items-center gap-2"><HeartHandshake className="h-5 w-5 text-forest" /><h2 className="font-serif text-xl">Transfer a meal</h2></div>
                <p className="mt-2 text-sm text-muted-foreground">Share a meal you won’t use with one of TiffinHub’s Nagpur partners.</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr]">
                  <div className="space-y-2"><Label htmlFor="share-date">Meal date</Label><Input id="share-date" type="date" min={getDateInIndia()} value={donateDate} onChange={(event) => setDonateDate(event.target.value)} /></div>
                  <div className="space-y-2"><Label htmlFor="share-partner">Partner</Label><Select value={ngoId} onValueChange={setNgoId}><SelectTrigger id="share-partner"><SelectValue placeholder="Choose a partner" /></SelectTrigger><SelectContent>{hub.partners.map((partner) => <SelectItem key={partner.id} value={String(partner.id)}>{partner.name}</SelectItem>)}</SelectContent></Select></div>
                </div>
                <Button className="mt-3" variant="secondary" onClick={() => void transferMeal()} disabled={actionBusy || !ngoId || !donateDate}><HeartHandshake /> Transfer meal</Button>
                {subscription.donated_dates.length > 0 && <p className="mt-3 text-xs text-muted-foreground">Transferred: {subscription.donated_dates.join(", ")}</p>}
              </div>
            </section>

            {portal?.orders.length ? (
              <section className="border-t border-border pt-5">
                <h2 className="font-serif text-xl">Recent orders</h2>
                <div className="mt-3 divide-y divide-border">
                  {portal.orders.map((order) => <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-semibold">{order.order_number}</p><p className="text-xs text-muted-foreground">{order.delivery_area} · {prettyLabel(order.status)}</p></div><div className="flex items-center gap-3"><span className="text-sm font-semibold">{formatRupees(Number(order.total_amount))}</span><Button variant="outline" size="sm" asChild><Link to="/track">Track</Link></Button></div></div>)}
                </div>
              </section>
            ) : null}
          </div>
        )}

        {portal && !subscription && <div className="mt-8 border-y border-border py-9 text-center"><PackageCheck className="mx-auto h-8 w-8 text-muted-foreground" /><h2 className="mt-3 font-serif text-xl">No matching subscription</h2><p className="mt-2 text-sm text-muted-foreground">Check your subscription reference and registered phone.</p><Button className="mt-4" variant="outline" asChild><Link to="/plans">Explore meal plans</Link></Button></div>}
        {!portal && <div className="mt-8 border-y border-border py-9 text-center"><p className="text-sm text-muted-foreground">Enter your subscription number and registered phone to view your meal schedule.</p></div>}
      </section>
    </>
  );
}
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { HandHeart, HeartHandshake, MapPin, Utensils } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PageIntro } from "@/components/tiffinhub/page-intro";
import { RouteError, RouteNotFound } from "@/components/tiffinhub/route-status";
import { createDirectDonation, donateSubscriptionMeal, getCustomerPortalData } from "@/lib/tiffinhub.functions";
import { donationHubQueryOptions } from "@/lib/tiffinhub.queries";
import { getDateInIndia, prettyLabel } from "@/lib/tiffinhub-logic";
import type { CustomerPortalData } from "@/lib/tiffinhub.types";
import { tiffinPageHead } from "@/lib/seo";

export const Route = createFileRoute("/donate")({
  loader: ({ context }) => context.queryClient.ensureQueryData(donationHubQueryOptions()),
  head: () => tiffinPageHead("Share a Meal | TiffinHub", "Transfer a subscription meal or sponsor fresh homestyle meals for TiffinHub’s Nagpur partners."),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: DonateRoute,
});

function DonateRoute() {
  const { data: hub } = useSuspenseQuery(donationHubQueryOptions());
  const queryClient = useQueryClient();
  const getPortal = useServerFn(getCustomerPortalData);
  const transferMeal = useServerFn(donateSubscriptionMeal);
  const sponsorMeals = useServerFn(createDirectDonation);
  const [phone, setPhone] = useState("");
  const [subscriptionNumber, setSubscriptionNumber] = useState("");
  const [portal, setPortal] = useState<CustomerPortalData | null>(null);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ngoId, setNgoId] = useState("");
  const [mealDate, setMealDate] = useState(getDateInIndia());
  const [mealSlot, setMealSlot] = useState<"lunch" | "dinner">("lunch");

  async function lookupSubscription(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLookupBusy(true);
    try {
      const result = await getPortal({ data: { subscription_number: subscriptionNumber.trim(), customer_phone: phone.trim() } });
      setPortal(result);
      if (!result.subscription) toast.error("No subscription matched those details.");
    } catch {
      toast.error("We couldn’t look up that subscription.");
    } finally {
      setLookupBusy(false);
    }
  }

  async function handleTransfer() {
    if (!portal?.subscription || !ngoId || !mealDate) return;
    setBusy(true);
    try {
      const result = await transferMeal({
        data: {
          subscription_number: portal.subscription.subscription_number,
          customer_phone: phone.trim(),
          ngo_id: Number(ngoId),
          donate_date: mealDate,
        },
      });
      toast.success(`Meal transferred to ${result.ngo_name}.`);
      const refreshed = await getPortal({ data: { subscription_number: subscriptionNumber.trim(), customer_phone: phone.trim() } });
      setPortal(refreshed);
      await queryClient.invalidateQueries({ queryKey: ["tiffinhub", "donations", "public"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "We couldn’t transfer that meal.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSponsorship(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const value = (key: string) => String(formData.get(key) ?? "").trim();
    if (!ngoId) {
      toast.error("Choose a partner organization.");
      return;
    }
    setBusy(true);
    try {
      const result = await sponsorMeals({
        data: {
          donor_name: value("donor_name"),
          donor_phone: value("donor_phone"),
          ngo_id: Number(ngoId),
          meals_count: Number(value("meals_count")),
          meal_slot: mealSlot,
          meal_date: value("meal_date"),
          notes: value("notes"),
        },
      });
      toast.success(`Meal sponsorship recorded for ${result.ngo_name}.`);
      form.reset();
      await queryClient.invalidateQueries({ queryKey: ["tiffinhub", "donations", "public"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "We couldn’t record that sponsorship.");
    } finally {
      setBusy(false);
    }
  }

  const subscription = portal?.subscription;

  return (
    <>
      <section className="border-b border-border bg-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <PageIntro eyebrow="Zero food waste · Nagpur" title="Share a meal, not a leftover" description="Transfer a subscription tiffin or sponsor fresh meals for a local partner." />
          <div className="mt-6 flex flex-wrap gap-8 border-t border-border pt-5">
            <div><p className="font-serif text-3xl text-forest">{hub.totalMeals}</p><p className="text-xs text-muted-foreground">meals shared in the sample records</p></div>
            <div><p className="font-serif text-3xl text-primary">{hub.partners.length}</p><p className="text-xs text-muted-foreground">Nagpur partners</p></div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="border-t-2 border-forest pt-5">
          <div className="flex items-center gap-2 text-forest"><HeartHandshake className="h-5 w-5" /><p className="text-xs font-semibold uppercase">For subscribers</p></div>
          <h2 className="mt-2 font-serif text-2xl">Transfer an upcoming meal</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Look up a subscription with its number and registered phone.</p>
          <form onSubmit={(event) => void lookupSubscription(event)} className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="donation-subscription">Subscription reference</Label><Input id="donation-subscription" value={subscriptionNumber} onChange={(event) => setSubscriptionNumber(event.target.value)} placeholder="SUB-…" required maxLength={30} /></div>
            <div className="space-y-2"><Label htmlFor="donation-phone">Registered phone</Label><Input id="donation-phone" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} required minLength={8} maxLength={20} /></div>
            <Button className="sm:col-span-2" type="submit" variant="outline" disabled={lookupBusy}>{lookupBusy ? "Checking…" : "Find subscription"}</Button>
          </form>
          {subscription && (
            <div className="mt-5 border-y border-border py-5">
              <p className="text-xs font-semibold uppercase text-forest">{subscription.subscription_number}</p>
              <h3 className="mt-1 font-serif text-xl">{subscription.plan?.name ?? "Meal plan"}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{prettyLabel(subscription.meal_slot)} · {prettyLabel(subscription.status)}</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="space-y-2"><Label htmlFor="transfer-meal-date">Meal date</Label><Input id="transfer-meal-date" type="date" min={getDateInIndia()} value={mealDate} onChange={(event) => setMealDate(event.target.value)} /></div>
                <div className="space-y-2"><Label htmlFor="transfer-partner">Partner</Label><Select value={ngoId} onValueChange={setNgoId}><SelectTrigger id="transfer-partner"><SelectValue placeholder="Choose partner" /></SelectTrigger><SelectContent>{hub.partners.map((partner) => <SelectItem key={partner.id} value={String(partner.id)}>{partner.name}</SelectItem>)}</SelectContent></Select></div>
              </div>
              <Button className="mt-3" variant="secondary" onClick={() => void handleTransfer()} disabled={busy || !ngoId}><HandHeart /> Transfer meal</Button>
            </div>
          )}
          {portal && !subscription && <p className="mt-4 text-sm text-muted-foreground">No matching subscription found. Check both details or sponsor a meal on this page.</p>}
        </div>

        <div className="border-t-2 border-primary pt-5">
          <div className="flex items-center gap-2 text-primary"><Utensils className="h-5 w-5" /><p className="text-xs font-semibold uppercase">Community support</p></div>
          <h2 className="mt-2 font-serif text-2xl">Sponsor meals for a partner</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Record a meal sponsorship for a local community center. No payment provider is connected in this preview.</p>
          <form onSubmit={(event) => void handleSponsorship(event)} className="mt-5 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="sponsor-name">Your name</Label><Input id="sponsor-name" name="donor_name" required minLength={2} maxLength={120} /></div>
              <div className="space-y-2"><Label htmlFor="sponsor-phone">Phone number</Label><Input id="sponsor-phone" name="donor_phone" type="tel" required minLength={8} maxLength={20} /></div>
              <div className="space-y-2"><Label htmlFor="sponsor-count">Number of meals</Label><Input id="sponsor-count" name="meals_count" type="number" min={1} max={50} defaultValue={2} required /></div>
              <div className="space-y-2"><Label htmlFor="sponsor-date">Meal date</Label><Input id="sponsor-date" name="meal_date" type="date" min={getDateInIndia()} defaultValue={getDateInIndia()} required /></div>
              <div className="space-y-2"><Label htmlFor="sponsor-partner">Nagpur partner</Label><Select value={ngoId} onValueChange={setNgoId}><SelectTrigger id="sponsor-partner"><SelectValue placeholder="Choose partner" /></SelectTrigger><SelectContent>{hub.partners.map((partner) => <SelectItem key={partner.id} value={String(partner.id)}>{partner.name}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-2"><Label htmlFor="sponsor-slot">Meal slot</Label><Select value={mealSlot} onValueChange={(value) => { if (value === "lunch" || value === "dinner") setMealSlot(value); }}><SelectTrigger id="sponsor-slot"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="lunch">Lunch</SelectItem><SelectItem value="dinner">Dinner</SelectItem></SelectContent></Select></div>
            </div>
            <div className="space-y-2"><Label htmlFor="sponsor-note">Occasion or note (optional)</Label><Textarea id="sponsor-note" name="notes" maxLength={300} rows={2} /></div>
            <Button type="submit" disabled={busy || !ngoId}>{busy ? "Recording…" : "Record meal sponsorship"} <HandHeart /></Button>
          </form>
        </div>
      </section>

      <section className="border-t border-border bg-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase text-forest">Verified partners</p><h2 className="mt-1 font-serif text-2xl">Nagpur community partners</h2></div><MapPin className="h-5 w-5 text-primary" /></div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {hub.partners.map((partner) => (
              <article key={partner.id} className="border-t border-border bg-background px-4 py-4">
                <p className="text-xs font-semibold text-forest">{partner.area}, Nagpur</p>
                <h3 className="mt-2 font-serif text-lg">{partner.name}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{partner.focus}</p>
                <p className="mt-2 text-xs leading-5 text-muted-foreground">{partner.address}</p>
                <p className="mt-3 text-xs font-semibold">{partner.meals_received} meals shared</p>
              </article>
            ))}
          </div>
          {hub.donations.length > 0 && (
            <div className="mt-10 border-t border-border pt-6">
              <h2 className="font-serif text-xl">Recent meal sharing</h2>
              <div className="mt-3 divide-y divide-border">
                {hub.donations.map((donation) => <div key={donation.donation_number} className="flex flex-wrap justify-between gap-3 py-3 text-sm"><span>{donation.meals_count} meal{donation.meals_count === 1 ? "" : "s"} · {donation.ngo_name} · {donation.meal_date}</span><span className="text-xs text-muted-foreground">{prettyLabel(donation.status)}</span></div>)}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
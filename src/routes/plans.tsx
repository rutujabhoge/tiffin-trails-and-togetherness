import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarCheck, PauseCircle, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageIntro } from "@/components/tiffinhub/page-intro";
import { PlanCard } from "@/components/tiffinhub/plan-card";
import { RouteError, RouteNotFound } from "@/components/tiffinhub/route-status";
import { plansQueryOptions } from "@/lib/tiffinhub.queries";
import { tiffinPageHead } from "@/lib/seo";

export const Route = createFileRoute("/plans")({
  loader: ({ context }) => context.queryClient.ensureQueryData(plansQueryOptions()),
  head: () => tiffinPageHead("Meal Plans | TiffinHub", "Compare TiffinHub’s weekly and monthly homestyle meal subscriptions in Nagpur."),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: PlansRoute,
});

function PlansRoute() {
  const { data: plans } = useSuspenseQuery(plansQueryOptions());

  return (
    <>
      <section className="border-b border-border bg-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <PageIntro eyebrow="Worry-free daily dining" title="Choose your meal rhythm" description="Start with a six-day trial or make a homestyle tiffin part of your 26-day month." />
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan) => <PlanCard key={plan.id} plan={plan} featured={plan.slug === "homestyle-daily"} />)}
        </div>
      </section>
      <section className="border-y border-border bg-muted/40">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3 lg:px-8">
          <div className="flex gap-3"><CalendarCheck className="mt-1 h-5 w-5 shrink-0 text-forest" /><div><h2 className="font-serif text-xl">Weekly trial</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Six meals to start a new routine.</p></div></div>
          <div className="flex gap-3"><Utensils className="mt-1 h-5 w-5 shrink-0 text-primary" /><div><h2 className="font-serif text-xl">Lunch, dinner, or both</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Choose the meal slot that works for your day.</p></div></div>
          <div className="flex gap-3"><PauseCircle className="mt-1 h-5 w-5 shrink-0 text-terracotta" /><div><h2 className="font-serif text-xl">Pause when plans change</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Pause selected dates in your customer portal; each date extends the end date by one day.</p></div></div>
        </div>
      </section>
      <section className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div><h2 className="font-serif text-2xl">Need help choosing?</h2><p className="mt-1 text-sm text-muted-foreground">Ask TiffinBot about the menu, Jain meals, or protein options.</p></div>
        <Button variant="outline" asChild><Link to="/menu">Browse the weekly menu <ArrowRight /></Link></Button>
      </section>
    </>
  );
}
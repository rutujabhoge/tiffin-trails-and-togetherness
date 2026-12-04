import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, HeartHandshake, MapPin, Utensils } from "lucide-react";
import thaliPhoto from "@/assets/tiffin-thali.jpg.asset.json";
import { Button } from "@/components/ui/button";
import { MenuItemCard } from "@/components/tiffinhub/menu-item-card";
import { PageIntro } from "@/components/tiffinhub/page-intro";
import { PlanCard } from "@/components/tiffinhub/plan-card";
import { RouteError, RouteNotFound } from "@/components/tiffinhub/route-status";
import { landingQueryOptions } from "@/lib/tiffinhub.queries";
import { tiffinPageHead } from "@/lib/seo";
import { resolveAppAssetUrl } from "@/lib/asset-urls";

export const Route = createFileRoute("/")({
  head: () => tiffinPageHead("TiffinHub | Ghar Ka Khana, Rozana", "Fresh homestyle tiffins, flexible meal plans, and Nagpur delivery from TiffinHub."),
  loader: ({ context }) => context.queryClient.ensureQueryData(landingQueryOptions()),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: Index,
});

function Index() {
  const { data } = useSuspenseQuery(landingQueryOptions());
  const spotlightPlans = data.plans.slice(0, 3);

  return (
    <>
      <section className="hero-image relative isolate flex min-h-[min(74vh,680px)] items-end overflow-hidden bg-foreground">
        <img src={resolveAppAssetUrl(thaliPhoto.url)} alt="A fresh homestyle Indian tiffin served on a steel thali" className="absolute inset-0 -z-20 h-full w-full object-cover" />
        <div className="hero-scrim absolute inset-0 -z-10" />
        <div className="mx-auto w-full max-w-7xl px-4 pb-14 pt-20 text-background sm:px-6 sm:pb-16 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase text-background/80">Nagpur · Fresh lunch and dinner</p>
            <h1 className="mt-3 font-serif text-5xl leading-[1.05] text-background sm:text-6xl">TiffinHub</h1>
            <p className="mt-4 font-serif text-2xl text-background sm:text-3xl">Ghar Ka Khana, Rozana.</p>
            <p className="mt-4 max-w-xl text-sm leading-6 text-background/85 sm:text-base">
              Daily homestyle meals, rotating thalis, and flexible subscriptions prepared for your table.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button size="lg" variant="secondary" asChild><Link to="/menu">Order today <ArrowRight /></Link></Button>
              <Button size="lg" variant="outline" className="text-foreground" asChild><Link to="/plans">Explore meal plans</Link></Button>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-background/35 pt-4 text-xs font-medium text-background/85">
              <span className="inline-flex items-center gap-2"><Utensils className="h-4 w-4" />7-day rotating menu</span>
              <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4" />10 Nagpur areas</span>
              <span className="inline-flex items-center gap-2"><HeartHandshake className="h-4 w-4" />Meals shared with local partners</span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
          <PageIntro eyebrow={`Today’s kitchen · ${data.today}`} title="Fresh from the tiffin counter" description="Choose a lunch or dinner from the rotating menu." />
          <Button variant="outline" asChild><Link to="/menu">Full weekly menu <ArrowRight /></Link></Button>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.todayItems.map((item) => <MenuItemCard key={item.id} item={item} />)}
        </div>
      </section>

      <section className="border-y border-border bg-muted/50">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
            <PageIntro eyebrow="Choose your rhythm" title="Meal plans made for everyday life" description="Start with a six-day week or settle into a 26-day monthly routine." />
            <Button variant="ghost" asChild><Link to="/plans">Compare all plans <ArrowRight /></Link></Button>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {spotlightPlans.map((plan, index) => <PlanCard key={plan.id} plan={plan} featured={index === 1} />)}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1fr_auto] md:items-center lg:px-8">
        <div>
          <p className="text-xs font-semibold uppercase text-forest">Share a meal</p>
          <h2 className="mt-2 max-w-2xl font-serif text-3xl">A plan changed? Let a fresh meal reach a neighbor.</h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            Transfer a subscription tiffin or sponsor meals through TiffinHub’s Nagpur partner network.
          </p>
        </div>
        <div className="flex items-center gap-5">
          <div className="text-right">
            <p className="font-serif text-3xl text-forest">{data.impact}</p>
            <p className="text-xs text-muted-foreground">meals shared in the sample records</p>
          </div>
          <Button asChild><Link to="/donate">Share a meal <ArrowRight /></Link></Button>
        </div>
      </section>
    </>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { Clock3, Leaf, ShieldCheck } from "lucide-react";
import thaliPhoto from "@/assets/tiffin-thali.jpg.asset.json";
import { PageIntro } from "@/components/tiffinhub/page-intro";
import { tiffinPageHead } from "@/lib/seo";
import { resolveAppAssetUrl } from "@/lib/asset-urls";

export const Route = createFileRoute("/about")({
  head: () => tiffinPageHead("About TiffinHub | Homestyle Meals in Nagpur", "Meet TiffinHub’s homestyle meal service, daily kitchen routine, and food standards."),
  component: AboutRoute,
});

function AboutRoute() {
  return (
    <>
      <section className="border-b border-border bg-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <PageIntro eyebrow="Our kitchen" title="Homestyle food for Nagpur’s everyday table" description="TiffinHub began with a familiar wish: a warm, balanced meal that feels like home, even on a busy day." />
        </div>
      </section>
      <section className="mx-auto grid max-w-7xl gap-9 px-4 py-12 sm:px-6 md:grid-cols-2 md:items-center lg:px-8">
        <img src={resolveAppAssetUrl(thaliPhoto.url)} alt="A freshly prepared tiffin meal with phulkas and vegetable dishes" className="aspect-[4/3] w-full rounded-md object-cover" />
        <div>
          <p className="text-xs font-semibold uppercase text-forest">Made fresh, served simply</p>
          <h2 className="mt-2 font-serif text-3xl">A daily dabba, made with care.</h2>
          <p className="mt-4 text-sm leading-7 text-muted-foreground">The TiffinHub menu follows the day: freshly prepared thalis, separate Jain options, high-protein meals, and add-ons for the moments between meals.</p>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">Lunch and dinner are planned around local delivery windows, with meal plans that can be paused when the week changes.</p>
        </div>
      </section>
      <section className="border-y border-border bg-muted/40">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
          <article className="border-l-2 border-primary pl-4">
            <Clock3 className="h-5 w-5 text-primary" />
            <h2 className="mt-3 font-serif text-xl">Cooked for the day</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Lunch and dinner menus follow distinct kitchen windows, with a rotating seven-day schedule.</p>
          </article>
          <article className="border-l-2 border-forest pl-4">
            <Leaf className="h-5 w-5 text-forest" />
            <h2 className="mt-3 font-serif text-xl">Options for different tables</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Browse vegetarian, Jain, non-vegetarian, and high-protein choices before ordering.</p>
          </article>
          <article className="border-l-2 border-saffron pl-4">
            <ShieldCheck className="h-5 w-5 text-terracotta" />
            <h2 className="mt-3 font-serif text-xl">A flexible routine</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Subscriptions can be paused by date, and an eligible meal can be shared with a local partner.</p>
          </article>
        </div>
      </section>
    </>
  );
}
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MenuItemCard } from "@/components/tiffinhub/menu-item-card";
import { PageIntro } from "@/components/tiffinhub/page-intro";
import { RouteError, RouteNotFound } from "@/components/tiffinhub/route-status";
import { DietaryFilter, MealFilter, MENU_DAYS, MenuDay, getTodayInIndia } from "@/lib/tiffinhub-logic";
import { menuQueryOptions } from "@/lib/tiffinhub.queries";
import { tiffinPageHead } from "@/lib/seo";

function parseDay(value: unknown): MenuDay | undefined {
  return MENU_DAYS.find((day) => day === value);
}

function parseMeal(value: unknown): MealFilter | undefined {
  return value === "all" || value === "lunch" || value === "dinner" ? value : undefined;
}

function parseDiet(value: unknown): DietaryFilter | undefined {
  return value === "all" || value === "veg" || value === "jain" || value === "fitness" || value === "non_veg"
    ? value
    : undefined;
}

export const Route = createFileRoute("/menu")({
  validateSearch: (search: Record<string, unknown>) => ({
    ...(parseDay(search["day"]) ? { day: parseDay(search["day"]) } : {}),
    ...(parseMeal(search["meal"]) ? { meal: parseMeal(search["meal"]) } : {}),
    ...(parseDiet(search["diet"]) ? { diet: parseDiet(search["diet"]) } : {}),
  }),
  loaderDeps: ({ search }) => ({
    day: search.day ?? getTodayInIndia(),
    meal: search.meal ?? "all",
    diet: search.diet ?? "all",
  }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(menuQueryOptions(deps.day, deps.meal, deps.diet)),
  head: () => tiffinPageHead("Weekly Menu | TiffinHub", "Browse TiffinHub’s rotating Nagpur meal menu by day, meal slot, and dietary preference."),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: MenuRoute,
});

function MenuRoute() {
  const search = Route.useSearch();
  const day = search.day ?? getTodayInIndia();
  const meal = search.meal ?? "all";
  const diet = search.diet ?? "all";
  const { data } = useSuspenseQuery(menuQueryOptions(day, meal, diet));

  return (
    <>
      <section className="border-b border-border bg-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <PageIntro eyebrow="Rotating homestyle menu" title="A different tiffin for every day" description="Choose a day, meal slot, and dietary preference to see what’s cooking." />
          <div className="mt-7 flex gap-2 overflow-x-auto pb-2">
            {MENU_DAYS.map((menuDay) => (
              <Button key={menuDay} size="sm" variant={day === menuDay ? "default" : "outline"} asChild>
                <Link to="/menu" search={{ ...search, day: menuDay }}>{menuDay.slice(0, 3).toUpperCase()}</Link>
              </Button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold uppercase text-muted-foreground"><CalendarDays className="h-3.5 w-3.5" />Meal</span>
            {(["all", "lunch", "dinner"] as const).map((value) => (
              <Button key={value} size="sm" variant={meal === value ? "secondary" : "ghost"} asChild>
                <Link to="/menu" search={{ ...search, meal: value }}>{value === "all" ? "All" : value === "lunch" ? "Lunch · 12–1:30" : "Dinner · 7:30–9"}</Link>
              </Button>
            ))}
            <span className="ml-2 inline-flex items-center gap-1 text-xs font-semibold uppercase text-muted-foreground"><Leaf className="h-3.5 w-3.5" />Diet</span>
            {([
              ["all", "All"],
              ["veg", "Pure veg"],
              ["jain", "Jain"],
              ["fitness", "High protein"],
              ["non_veg", "Non-veg"],
            ] as const).map(([value, label]) => (
              <Button key={value} size="sm" variant={diet === value ? "default" : "outline"} asChild>
                <Link to="/menu" search={{ ...search, diet: value }}>{label}</Link>
              </Button>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase text-forest">{day} menu</p>
            <h2 className="mt-1 font-serif text-2xl">{data.items.length} meals for this filter</h2>
          </div>
          <Link to="/plans" className="inline-flex items-center gap-1 text-sm font-semibold text-primary">Meal plans <ArrowRight className="h-4 w-4" /></Link>
        </div>
        {data.items.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((item) => <MenuItemCard key={item.id} item={item} />)}
          </div>
        ) : (
          <div className="border-y border-border py-12 text-center">
            <h3 className="font-serif text-xl">Nothing matches this combination</h3>
            <p className="mt-2 text-sm text-muted-foreground">Try another meal slot or dietary filter.</p>
            <Button className="mt-4" variant="outline" asChild><Link to="/menu">Reset filters</Link></Button>
          </div>
        )}
      </section>

      {data.addons.length > 0 && (
        <section className="border-t border-border bg-muted/40">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <PageIntro eyebrow="Add something extra" title="Sides & add-ons" description="Add fresh phulkas, cooling chaas, curd, or a sweet to your dabba." />
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {data.addons.map((item) => <MenuItemCard key={item.id} item={item} />)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
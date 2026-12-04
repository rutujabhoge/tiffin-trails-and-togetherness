import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { AdminFrame } from "@/components/tiffinhub/admin-frame";
import { RouteError, RouteNotFound } from "@/components/tiffinhub/route-status";
import { MENU_DAYS, prettyLabel } from "@/lib/tiffinhub-logic";
import type { MenuDay } from "@/lib/tiffinhub-logic";
import { adminMenuQueryOptions } from "@/lib/tiffinhub.queries";
import { addAdminMenuItem, setAdminMenuAvailability } from "@/lib/tiffinhub-admin.functions";
import { tiffinPageHead } from "@/lib/seo";
import { resolveAppAssetUrl } from "@/lib/asset-urls";

function parseDay(value: unknown): MenuDay | "all" | undefined {
  if (value === "all") return "all";
  return MENU_DAYS.find((day) => day === value);
}

const MENU_CATEGORIES = ["thali", "combo", "addon", "special"] as const;
const MEAL_TYPES = ["lunch", "dinner", "both"] as const;
const DIETARY_TYPES = ["veg", "non_veg", "jain", "fitness"] as const;

export const Route = createFileRoute("/_authenticated/admin/menu")({
  validateSearch: (search: Record<string, unknown>) => {
    const day = parseDay(search["day"]);
    return day ? { day } : {};
  },
  loaderDeps: ({ search }) => ({ day: search.day ?? "all" }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(adminMenuQueryOptions(deps.day)),
  head: () => tiffinPageHead("Menu Editor | TiffinHub", "Add TiffinHub dishes and update menu availability for the Nagpur kitchen."),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: AdminMenuRoute,
});

function AdminMenuRoute() {
  const search = Route.useSearch();
  const day = search.day ?? "all";
  const { data: items } = useSuspenseQuery(adminMenuQueryOptions(day));
  const queryClient = useQueryClient();
  const addItem = useServerFn(addAdminMenuItem);
  const setAvailability = useServerFn(setAdminMenuAvailability);
  const [busy, setBusy] = useState(false);
  const [category, setCategory] = useState<(typeof MENU_CATEGORIES)[number]>("thali");
  const [mealType, setMealType] = useState<(typeof MEAL_TYPES)[number]>("lunch");
  const [dayOfWeek, setDayOfWeek] = useState<MenuDay | "all">("all");
  const [dietaryType, setDietaryType] = useState<(typeof DIETARY_TYPES)[number]>("veg");

  async function handleAddItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const field = (name: string) => String(values.get(name) ?? "").trim();
    setBusy(true);
    try {
      await addItem({
        data: {
          name: field("name"),
          category,
          meal_type: mealType,
          day_of_week: dayOfWeek,
          dietary_type: dietaryType,
          description: field("description"),
          items_breakdown: field("items_breakdown"),
          calories: Number(field("calories")),
          protein_g: Number(field("protein_g")),
          price: Number(field("price")),
        },
      });
      form.reset();
      toast.success("Menu item added.");
      await queryClient.invalidateQueries({ queryKey: ["tiffinhub", "admin", "menu"] });
      await queryClient.invalidateQueries({ queryKey: ["tiffinhub", "menu"] });
      await queryClient.invalidateQueries({ queryKey: ["tiffinhub", "landing"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn’t add that menu item.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleAvailability(id: number, isAvailable: boolean) {
    try {
      await setAvailability({ data: { id, is_available: isAvailable } });
      await queryClient.invalidateQueries({ queryKey: ["tiffinhub", "admin", "menu"] });
      await queryClient.invalidateQueries({ queryKey: ["tiffinhub", "menu"] });
      await queryClient.invalidateQueries({ queryKey: ["tiffinhub", "landing"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn’t change availability.");
    }
  }

  return (
    <AdminFrame active="/admin/menu" title="Daily menu editor" description="Add dishes and keep availability current for the customer menu.">
      <form onSubmit={(event) => void handleAddItem(event)} className="space-y-5 border-b border-border pb-7">
        <div><p className="text-xs font-semibold uppercase text-primary">Add a dish</p><h2 className="mt-1 font-serif text-xl">New menu item</h2></div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2"><Label htmlFor="menu-name">Name</Label><Input id="menu-name" name="name" required minLength={2} maxLength={120} /></div>
          <div className="space-y-2"><Label htmlFor="menu-category">Category</Label><Select value={category} onValueChange={(value) => { const next = MENU_CATEGORIES.find((candidate) => candidate === value); if (next) setCategory(next); }}><SelectTrigger id="menu-category"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="thali">Thali</SelectItem><SelectItem value="addon">Add-on</SelectItem><SelectItem value="combo">Combo</SelectItem><SelectItem value="special">Special</SelectItem></SelectContent></Select></div>
          <div className="space-y-2"><Label htmlFor="menu-meal">Meal slot</Label><Select value={mealType} onValueChange={(value) => { const next = MEAL_TYPES.find((candidate) => candidate === value); if (next) setMealType(next); }}><SelectTrigger id="menu-meal"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="lunch">Lunch</SelectItem><SelectItem value="dinner">Dinner</SelectItem><SelectItem value="both">Both</SelectItem></SelectContent></Select></div>
          <div className="space-y-2"><Label htmlFor="menu-day">Day</Label><Select value={dayOfWeek} onValueChange={(value) => { const next = parseDay(value); if (next) setDayOfWeek(next); }}><SelectTrigger id="menu-day"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Every day</SelectItem>{MENU_DAYS.map((value) => <SelectItem key={value} value={value}>{prettyLabel(value)}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-2"><Label htmlFor="menu-diet">Dietary type</Label><Select value={dietaryType} onValueChange={(value) => { const next = DIETARY_TYPES.find((candidate) => candidate === value); if (next) setDietaryType(next); }}><SelectTrigger id="menu-diet"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="veg">Pure veg</SelectItem><SelectItem value="jain">Jain</SelectItem><SelectItem value="fitness">High protein</SelectItem><SelectItem value="non_veg">Non-veg</SelectItem></SelectContent></Select></div>
          <div className="space-y-2"><Label htmlFor="menu-price">Price (₹)</Label><Input id="menu-price" name="price" type="number" min="0" max="10000" step="0.5" required /></div>
          <div className="space-y-2"><Label htmlFor="menu-calories">Calories</Label><Input id="menu-calories" name="calories" type="number" min="0" max="5000" defaultValue={550} required /></div>
          <div className="space-y-2"><Label htmlFor="menu-protein">Protein (g)</Label><Input id="menu-protein" name="protein_g" type="number" min="0" max="500" defaultValue={18} required /></div>
          <div className="space-y-2 sm:col-span-2"><Label htmlFor="menu-description">Description</Label><Textarea id="menu-description" name="description" required minLength={5} maxLength={1000} rows={2} /></div>
          <div className="space-y-2 sm:col-span-2"><Label htmlFor="menu-breakdown">What’s inside (optional)</Label><Textarea id="menu-breakdown" name="items_breakdown" maxLength={1000} rows={2} /></div>
        </div>
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Add menu item"}</Button>
      </form>

      <section className="pt-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs font-semibold uppercase text-forest">Kitchen availability</p><h2 className="mt-1 font-serif text-xl">Configured dishes · {items.length}</h2></div>
          <div className="flex flex-wrap gap-2">{(["all", ...MENU_DAYS] as const).map((value) => <Button key={value} size="sm" variant={day === value ? "secondary" : "ghost"} asChild><Link to="/admin/menu" search={value === "all" ? {} : { day: value }}>{value === "all" ? "All days" : value.slice(0, 3)}</Link></Button>)}</div>
        </div>
        <div className="mt-4 overflow-x-auto rounded-md border border-border bg-card">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="bg-muted/50 text-xs uppercase text-muted-foreground"><tr><th className="px-4 py-3">Dish</th><th className="px-4 py-3">Day · slot</th><th className="px-4 py-3">Diet</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Macros</th><th className="px-4 py-3">Available</th></tr></thead>
            <tbody className="divide-y divide-border">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3"><div className="flex items-center gap-3"><img src={resolveAppAssetUrl(item.image_url ?? "")} alt="" className="h-12 w-12 rounded-sm object-cover" /><span>{item.name}<span className="block text-xs text-muted-foreground">{prettyLabel(item.category)}</span></span></div></td>
                  <td className="px-4 py-3">{prettyLabel(item.day_of_week)}<span className="block text-xs text-muted-foreground">{prettyLabel(item.meal_type)}</span></td>
                  <td className="px-4 py-3">{prettyLabel(item.dietary_type)}</td>
                  <td className="px-4 py-3">₹{Math.round(Number(item.price))}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{item.calories} kcal · {item.protein_g}g protein</td>
                  <td className="px-4 py-3"><div className="flex items-center gap-2"><Checkbox id={`available-${item.id}`} checked={item.is_available} onCheckedChange={(checked) => void toggleAvailability(item.id, checked === true)} /><Label htmlFor={`available-${item.id}`}>{item.is_available ? "Available" : "Sold out"}</Label></div></td>
                </tr>
              ))}
              {items.length === 0 && <tr><td className="px-4 py-8 text-center text-muted-foreground" colSpan={6}>No dishes are configured for that day.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </AdminFrame>
  );
}
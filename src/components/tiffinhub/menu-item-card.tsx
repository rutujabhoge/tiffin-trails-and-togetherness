import { Flame, Plus, Utensils } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCart } from "@/components/tiffinhub/cart-provider";
import thaliPhoto from "@/assets/tiffin-thali.jpg.asset.json";
import { formatRupees, prettyLabel } from "@/lib/tiffinhub-logic";
import { resolveAppAssetUrl } from "@/lib/asset-urls";
import type { MenuItem } from "@/lib/tiffinhub.types";

const dietaryStyle: Record<string, string> = {
  veg: "diet-badge-veg",
  jain: "diet-badge-jain",
  fitness: "diet-badge-fitness",
  non_veg: "diet-badge-nonveg",
};

export function MenuItemCard({ item }: { item: MenuItem }) {
  const { addItem } = useCart();
  const imageUrl = resolveAppAssetUrl(item.image_url ?? thaliPhoto.url);

  return (
    <article className="menu-card group overflow-hidden rounded-md border border-border bg-card shadow-sm">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <img
          src={imageUrl}
          alt={item.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.035]"
        />
        <Badge className={`absolute left-3 top-3 border-0 ${dietaryStyle[item.dietary_type] ?? ""}`}>
          <span className="mr-1.5 inline-flex h-3 w-3 items-center justify-center rounded-full border border-current text-[8px] leading-none">
            {item.dietary_type === "non_veg" ? "•" : ""}
          </span>
          {item.dietary_type === "fitness" ? `${item.protein_g}g protein` : prettyLabel(item.dietary_type)}
        </Badge>
        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-sm bg-background/90 px-2 py-1 text-[11px] font-semibold text-foreground">
          <Utensils className="h-3 w-3" />
          {prettyLabel(item.meal_type)}
        </span>
      </div>
      <div className="flex min-h-60 flex-col p-4">
        <div className="flex-1">
          <p className="mb-1 text-xs font-semibold uppercase text-forest">{prettyLabel(item.day_of_week)} menu</p>
          <h3 className="font-serif text-xl leading-tight text-foreground">{item.name}</h3>
          <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">{item.description}</p>
          {item.items_breakdown && (
            <p className="mt-3 border-l-2 border-primary/60 pl-3 text-xs leading-5 text-muted-foreground">
              {item.items_breakdown}
            </p>
          )}
        </div>
        <div className="mt-4 flex items-end justify-between border-t border-border pt-3">
          <div>
            <p className="text-[11px] uppercase text-muted-foreground">One tiffin</p>
            <p className="font-serif text-2xl font-semibold text-foreground">{formatRupees(Number(item.price))}</p>
            <p className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1"><Flame className="h-3 w-3" />{item.calories} kcal</span>
              <span>{item.protein_g}g protein</span>
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => addItem({
              id: item.id,
              name: item.name,
              price: Number(item.price),
              imageUrl,
              category: item.category,
            })}
            aria-label={`Add ${item.name} to cart`}
          >
            <Plus /> Add
          </Button>
        </div>
      </div>
    </article>
  );
}
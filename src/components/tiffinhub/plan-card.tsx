import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatRupees } from "@/lib/tiffinhub-logic";
import type { MealPlan } from "@/lib/tiffinhub.types";

export function PlanCard({ plan, featured = false }: { plan: MealPlan; featured?: boolean }) {
  return (
    <article className={`plan-card flex min-h-full flex-col rounded-md border p-5 ${featured ? "plan-card-featured" : "border-border bg-card"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase text-forest">{plan.dietary_type === "fitness" ? "FitPro" : "Homestyle"}</p>
          <h3 className="mt-1 font-serif text-2xl leading-tight text-foreground">{plan.name}</h3>
        </div>
        {plan.badge && <Badge variant={featured ? "default" : "outline"}>{plan.badge}</Badge>}
      </div>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">{plan.description}</p>
      <div className="my-5 border-y border-border py-4">
        <p className="text-xs uppercase text-muted-foreground">Per meal</p>
        <p className="font-serif text-3xl font-semibold text-foreground">{formatRupees(Number(plan.price_per_meal))}</p>
        <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">6-day week</p>
            <p className="font-semibold">{formatRupees(Number(plan.weekly_price))}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">26-day month</p>
            <p className="font-semibold text-forest">{formatRupees(Number(plan.monthly_price))}</p>
          </div>
        </div>
      </div>
      <ul className="mb-6 flex-1 space-y-2">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2 text-sm text-muted-foreground">
            <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
      <Button variant={featured ? "default" : "outline"} className="w-full" asChild>
        <Link to="/checkout" search={{ planId: plan.id }}>
          Choose this plan <ArrowRight />
        </Link>
      </Button>
    </article>
  );
}
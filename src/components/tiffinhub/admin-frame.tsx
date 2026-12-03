import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ClipboardList, HandHeart, LayoutDashboard, LogOut, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

const adminLinks = [
  { to: "/admin" as const, label: "Overview", icon: LayoutDashboard },
  { to: "/admin/orders" as const, label: "Orders", icon: ClipboardList },
  { to: "/admin/menu" as const, label: "Menu", icon: Utensils },
  { to: "/admin/subscriptions" as const, label: "Subscribers", icon: ClipboardList },
  { to: "/admin/donations" as const, label: "Meal sharing", icon: HandHeart },
];

export function AdminFrame({
  active,
  title,
  description,
  children,
}: {
  active: (typeof adminLinks)[number]["to"];
  title: string;
  description: string;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    await supabase.auth.signOut();
    await navigate({ to: "/" });
  }

  return (
    <div className="min-h-[calc(100vh-4.5rem)] bg-muted/40">
      <header className="bg-foreground text-background">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-7 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8">
          <div>
            <p className="text-xs font-semibold uppercase text-primary">TiffinHub kitchen</p>
            <h1 className="mt-1 font-serif text-3xl">{title}</h1>
            <p className="mt-2 max-w-2xl text-sm text-background/65">{description}</p>
          </div>
          <Button variant="outline" onClick={() => void signOut()} disabled={signingOut} className="border-background/30 bg-transparent text-background hover:bg-background/10 hover:text-background">
            <LogOut /> {signingOut ? "Signing out…" : "Sign out"}
          </Button>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav className="custom-scroll flex gap-2 overflow-x-auto border-b border-border py-3" aria-label="Kitchen administration">
          {adminLinks.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className={`inline-flex shrink-0 items-center gap-2 rounded-sm px-3 py-2 text-sm font-medium transition-colors ${active === to ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-background hover:text-foreground"}`}>
              <Icon className="h-4 w-4" /> {label}
            </Link>
          ))}
        </nav>
        <div className="py-7">{children}</div>
      </div>
    </div>
  );
}
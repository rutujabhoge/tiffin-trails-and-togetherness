import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Menu, Minus, Plus, ShoppingBag, Soup, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CartProvider, useCart } from "@/components/tiffinhub/cart-provider";
import { TiffinBotWidget } from "@/components/tiffinhub/tiffinbot-widget";
import { deliveryFeeForSubtotal, formatRupees } from "@/lib/tiffinhub-logic";
import { resolveAppAssetUrl } from "@/lib/asset-urls";

const navigation = [
  { to: "/menu" as const, label: "Weekly menu" },
  { to: "/plans" as const, label: "Meal plans" },
  { to: "/track" as const, label: "Track order" },
  { to: "/profile" as const, label: "My dabba" },
  { to: "/donate" as const, label: "Share a meal" },
];

function CartControl() {
  const [cartOpen, setCartOpen] = useState(false);
  const { items, count, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  const deliveryFee = deliveryFeeForSubtotal(subtotal);

  return (
    <Sheet open={cartOpen} onOpenChange={setCartOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon" className="relative" aria-label={`Open cart, ${count} items`} title="Open cart">
          <ShoppingBag />
          {count > 0 && <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">{count}</span>}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b border-border bg-muted/50 px-5 py-5 text-left">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-sm bg-primary/10 text-primary"><Soup /></span>
            <div>
              <SheetTitle className="font-serif text-xl">Your dabba cart</SheetTitle>
              <SheetDescription>Freshly cooked to order</SheetDescription>
            </div>
          </div>
        </SheetHeader>
        <div className="custom-scroll flex-1 space-y-3 overflow-y-auto p-4">
          {items.length === 0 ? (
            <div className="grid min-h-64 place-items-center text-center">
              <div>
                <Soup className="mx-auto h-10 w-10 text-muted-foreground" />
                <h3 className="mt-3 font-serif text-xl">Your cart is waiting</h3>
                <p className="mt-1 max-w-xs text-sm text-muted-foreground">Choose a thali or add a side from the weekly menu.</p>
                <Button asChild className="mt-4"><Link to="/menu">Browse menu</Link></Button>
              </div>
            </div>
          ) : (
            items.map((item) => (
              <article key={item.id} className="flex gap-3 border-b border-border pb-3 last:border-0">
                <img src={resolveAppAssetUrl(item.imageUrl)} alt="" className="h-16 w-16 shrink-0 rounded-sm object-cover" />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold">{item.name}</h3>
                  <p className="mt-1 text-sm text-primary">{formatRupees(item.price * item.quantity)}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <Button type="button" variant="outline" size="icon" className="h-7 w-7" aria-label={`Reduce ${item.name}`} onClick={() => updateQuantity(item.id, -1)}><Minus /></Button>
                    <span className="min-w-5 text-center text-sm tabular-nums">{item.quantity}</span>
                    <Button type="button" variant="outline" size="icon" className="h-7 w-7" aria-label={`Add one ${item.name}`} onClick={() => updateQuantity(item.id, 1)}><Plus /></Button>
                    <Button type="button" variant="ghost" size="icon" className="ml-auto h-7 w-7 text-muted-foreground" aria-label={`Remove ${item.name}`} onClick={() => removeItem(item.id)}><Trash2 /></Button>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
        {items.length > 0 && (
          <div className="space-y-3 border-t border-border bg-muted/40 p-5">
            <div className="flex justify-between text-sm"><span className="text-muted-foreground">Subtotal</span><span>{formatRupees(subtotal)}</span></div>
            <div className="flex justify-between text-sm"><span className="text-muted-foreground">Delivery</span><span>{deliveryFee === 0 ? <Badge variant="secondary">Free</Badge> : formatRupees(deliveryFee)}</span></div>
            <div className="flex justify-between border-t border-border pt-3 font-semibold"><span>Total</span><span>{formatRupees(subtotal + deliveryFee)}</span></div>
            <Button className="w-full" asChild><Link to="/checkout" onClick={() => setCartOpen(false)}>Continue to checkout <ArrowRight /></Link></Button>
            <Button type="button" variant="ghost" size="sm" className="w-full text-muted-foreground" onClick={clearCart}>Clear cart</Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function SiteChrome({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="bg-forest px-4 py-2 text-center text-xs font-medium text-forest-foreground sm:text-sm">
        Fresh lunch & dinner across Nagpur <span className="mx-2 opacity-50">·</span> Free delivery on orders of ₹300 or more
      </div>
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex min-w-0 items-center gap-2.5" aria-label="TiffinHub home">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-sm bg-primary text-primary-foreground"><Soup className="h-5 w-5" /></span>
            <span className="min-w-0">
              <span className="block font-serif text-xl leading-none">Tiffin<span className="text-primary">Hub</span></span>
              <span className="mt-1 block text-[9px] font-semibold uppercase text-muted-foreground">Ghar Ka Khana, Rozana</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-5 lg:flex" aria-label="Main navigation">
            {navigation.map((item) => (
              <Link key={item.to} to={item.to} className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">{item.label}</Link>
            ))}
            <Link to="/about" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">Our kitchen</Link>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <CartControl />
            <Button className="hidden sm:inline-flex" asChild><Link to="/menu">Order now <ArrowRight /></Link></Button>
            <Button variant="outline" size="icon" className="lg:hidden" aria-label={mobileOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileOpen} onClick={() => setMobileOpen((value) => !value)}>
              {mobileOpen ? <X /> : <Menu />}
            </Button>
          </div>
        </div>
        {mobileOpen && (
          <nav className="grid gap-1 border-t border-border px-4 py-3 lg:hidden" aria-label="Mobile navigation">
            {[...navigation, { to: "/about" as const, label: "Our kitchen" }, { to: "/contact" as const, label: "Contact" }].map((item) => (
              <Link key={item.to} to={item.to} onClick={() => setMobileOpen(false)} className="rounded-sm px-3 py-2.5 text-sm font-medium hover:bg-muted">{item.label}</Link>
            ))}
          </nav>
        )}
      </header>

      <main id="main-content">{children}</main>

      <footer className="border-t border-border bg-foreground text-background">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
          <div>
            <Link to="/" className="inline-flex items-center gap-2 font-serif text-2xl"><Soup className="h-6 w-6 text-primary" />TiffinHub</Link>
            <p className="mt-3 max-w-sm text-sm leading-6 text-background/70">Homestyle daily meals, prepared fresh and delivered across Nagpur.</p>
          </div>
          <div>
            <h2 className="text-sm font-semibold">Explore</h2>
            <div className="mt-3 grid gap-2 text-sm text-background/70">
              <Link to="/menu" className="hover:text-background">Weekly menu</Link>
              <Link to="/plans" className="hover:text-background">Meal plans</Link>
              <Link to="/donate" className="hover:text-background">Share a meal</Link>
              <Link to="/admin" className="hover:text-background">Kitchen staff sign-in</Link>
            </div>
          </div>
          <div>
            <h2 className="text-sm font-semibold">Nagpur support</h2>
            <p className="mt-3 text-sm text-background/70">Lunch 12:00–13:30<br />Dinner 19:30–21:00</p>
            <a href="tel:+919876543210" className="mt-3 inline-block text-sm font-semibold text-background">+91 98765 43210</a>
            <div className="mt-3"><Link to="/contact" className="text-sm text-background/70 underline underline-offset-4 hover:text-background">Contact TiffinHub</Link></div>
          </div>
        </div>
        <div className="border-t border-background/15 px-4 py-4 text-center text-xs text-background/55">© 2026 TiffinHub · Ghar Ka Khana, Rozana</div>
      </footer>
      <TiffinBotWidget />
    </div>
  );
}

export function TiffinHubShell({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      <SiteChrome>{children}</SiteChrome>
    </CartProvider>
  );
}
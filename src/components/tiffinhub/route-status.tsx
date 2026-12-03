import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <main className="mx-auto grid min-h-[50vh] max-w-3xl place-items-center px-4 py-16 text-center">
      <div>
        <p className="text-xs font-semibold uppercase text-terracotta">A moment in the kitchen</p>
        <h1 className="mt-2 font-serif text-3xl">This page couldn’t load</h1>
        <p className="mt-3 text-sm text-muted-foreground">{error instanceof Error ? error.message : "Please try again."}</p>
        <Button className="mt-5" onClick={() => { void router.invalidate(); reset(); }}>Try again</Button>
      </div>
    </main>
  );
}

export function RouteNotFound() {
  return (
    <main className="mx-auto grid min-h-[50vh] max-w-3xl place-items-center px-4 py-16 text-center">
      <div>
        <p className="text-xs font-semibold uppercase text-forest">Not on today’s menu</p>
        <h1 className="mt-2 font-serif text-3xl">We couldn’t find that page</h1>
        <p className="mt-3 text-sm text-muted-foreground">Return to TiffinHub and explore the weekly menu.</p>
      </div>
    </main>
  );
}
import { createFileRoute } from "@tanstack/react-router";
import { AuthPanel } from "@/components/tiffinhub/auth-panel";
import { tiffinPageHead } from "@/lib/seo";

export const Route = createFileRoute("/auth")({
  head: () => tiffinPageHead("Kitchen Sign In | TiffinHub", "Sign in to TiffinHub’s protected kitchen administration area."),
  component: AuthRoute,
});

function AuthRoute() {
  return (
    <main className="grid min-h-[calc(100vh-4.5rem)] place-items-center px-4 py-12">
      <AuthPanel />
    </main>
  );
}
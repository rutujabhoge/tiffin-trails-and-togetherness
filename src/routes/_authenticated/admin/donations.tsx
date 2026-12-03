import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AdminFrame } from "@/components/tiffinhub/admin-frame";
import { RouteError, RouteNotFound } from "@/components/tiffinhub/route-status";
import { prettyLabel } from "@/lib/tiffinhub-logic";
import { adminDonationsQueryOptions } from "@/lib/tiffinhub.queries";
import { updateAdminDonationStatus } from "@/lib/tiffinhub-admin.functions";
import { tiffinPageHead } from "@/lib/seo";

const DONATION_STATUSES = ["scheduled", "picked_up", "delivered_to_ngo"] as const;
type DonationStatus = (typeof DONATION_STATUSES)[number];
type DonationFilter = "all" | DonationStatus;

export const Route = createFileRoute("/_authenticated/admin/donations")({
  validateSearch: (search: Record<string, unknown>): { status?: DonationStatus } => {
    const status = DONATION_STATUSES.find((candidate) => candidate === search["status"]);
    return status ? { status } : {};
  },
  loaderDeps: ({ search }): { status: DonationFilter } => ({ status: search.status ?? "all" }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(adminDonationsQueryOptions(deps.status)),
  head: () => tiffinPageHead("Kitchen Meal Sharing | TiffinHub", "Manage meal transfers and community sponsorship deliveries to TiffinHub’s Nagpur partners."),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: AdminDonationsRoute,
});

function AdminDonationsRoute() {
  const search = Route.useSearch();
  const status = search.status ?? "all";
  const { data: donations } = useSuspenseQuery(adminDonationsQueryOptions(status));
  const updateStatus = useServerFn(updateAdminDonationStatus);
  const queryClient = useQueryClient();

  async function changeStatus(id: number, value: string) {
    const nextStatus = DONATION_STATUSES.find((candidate) => candidate === value);
    if (!nextStatus) return;
    try {
      await updateStatus({ data: { id, status: nextStatus } });
      await queryClient.invalidateQueries({ queryKey: ["tiffinhub", "admin", "donations"] });
      await queryClient.invalidateQueries({ queryKey: ["tiffinhub", "admin", "dashboard"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn’t update dispatch status.");
    }
  }

  return (
    <AdminFrame active="/admin/donations" title="Meal sharing dispatch" description="Track meals transferred from subscriptions and community sponsorships.">
      <div className="mb-5 flex flex-wrap gap-2">{(["all", ...DONATION_STATUSES] as const).map((value) => <Button key={value} size="sm" variant={status === value ? "secondary" : "outline"} asChild><Link to="/admin/donations" search={value === "all" ? {} : { status: value }}>{value === "all" ? "All meals" : prettyLabel(value)}</Link></Button>)}</div>
      <div className="divide-y divide-border border-y border-border">
        {donations.map((donation) => (
          <article key={donation.id} className="grid gap-4 py-5 sm:grid-cols-[1fr_auto] sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{donation.donation_number}</p><span className="rounded-sm bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">{prettyLabel(donation.source_type)}</span></div>
              <p className="mt-1 text-sm">{donation.meals_count} meal{donation.meals_count === 1 ? "" : "s"} · {donation.donor_name} · {donation.donor_phone}</p>
              <p className="mt-1 text-xs text-muted-foreground">{donation.partner?.name ?? "Partner"} · {donation.partner?.area ?? "Nagpur"} · {donation.meal_date} · {prettyLabel(donation.meal_slot)}</p>
              {donation.notes && <p className="mt-2 text-xs text-muted-foreground">{donation.notes}</p>}
            </div>
            <Select value={donation.status} onValueChange={(value) => void changeStatus(donation.id, value)}><SelectTrigger className="w-48"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="scheduled">Scheduled</SelectItem><SelectItem value="picked_up">Picked up</SelectItem><SelectItem value="delivered_to_ngo">Delivered to partner</SelectItem></SelectContent></Select>
          </article>
        ))}
        {donations.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">No meal transfers match this filter.</p>}
      </div>
      <div className="mt-5"><Button variant="ghost" size="sm" asChild><Link to="/donate">Public meal sharing page</Link></Button></div>
    </AdminFrame>
  );
}
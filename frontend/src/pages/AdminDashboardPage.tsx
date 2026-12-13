import { Link } from "react-router-dom";
import { CalendarDays, IndianRupee, Plus, Ticket, Users, Wallet } from "lucide-react";

import { StatCard } from "../components/admin/StatCard";
import { PageHeader } from "../components/common/PageHeader";
import { ButtonLink } from "../components/ui/Button";
import { ErrorState, Skeleton } from "../components/ui/Feedback";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useFetch } from "../hooks/useFetch";
import { adminService } from "../services/adminService";
import { eventService } from "../services/eventService";
import { formatDateTime, formatPrice } from "../utils/format";

export function AdminDashboardPage() {
  useDocumentTitle("Admin overview");
  const stats = useFetch(() => adminService.stats(), []);
  const next = useFetch(() => eventService.search({ page_size: 5 }), []);
  const s = stats.data;

  return (
    <div className="space-y-10">
      <PageHeader
        title="Overview"
        description="Live numbers from confirmed bookings."
        action={<ButtonLink to="/admin/events/new"><Plus className="h-4 w-4" aria-hidden="true" />Add event</ButtonLink>}
      />

      {stats.error ? (
        <ErrorState message={stats.error} onRetry={stats.reload} />
      ) : stats.loading || !s ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-32" />)}</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard label="Total events" value={String(s.total_events)} icon={CalendarDays} hint={`${s.upcoming_events} upcoming`} />
          <StatCard label="Total bookings" value={String(s.total_bookings)} icon={Ticket} hint="Confirmed only" />
          <StatCard label="Tickets sold" value={String(s.tickets_sold)} icon={Users} />
          <StatCard label="Available seats" value={String(s.available_seats)} icon={Users} hint="Across upcoming events" />
          <StatCard label="Revenue" value={formatPrice(s.revenue)} icon={IndianRupee} hint="From confirmed bookings" />
          <StatCard label="Average booking" value={s.total_bookings ? formatPrice(Number(s.revenue) / s.total_bookings) : "—"} icon={Wallet} />
        </div>
      )}

      <section aria-labelledby="next-heading">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="next-heading" className="text-title">Next five events</h2>
          <Link to="/admin/events" className="text-sm font-bold text-accent-strong hover:underline">Manage all</Link>
        </div>
        {next.error ? (
          <ErrorState message={next.error} onRetry={next.reload} />
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line bg-white">
            {(next.data?.items ?? []).map((e) => (
              <li key={e.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate font-bold">{e.name}</p>
                  <p className="truncate text-sm text-ink-muted">{formatDateTime(e.event_date)} · {e.venue}</p>
                </div>
                <p className="text-sm font-semibold text-ink-soft">{e.available_seats}/{e.total_seats} seats left</p>
              </li>
            ))}
            {!next.loading && (next.data?.items.length ?? 0) === 0 && <li className="p-6 text-center text-sm text-ink-muted">No upcoming events.</li>}
          </ul>
        )}
      </section>
    </div>
  );
}

import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CalendarX2, Pencil, Plus, Search, Trash2, UserPlus } from "lucide-react";

import { AddSeatsModal } from "../components/admin/AddSeatsModal";
import { PageHeader } from "../components/common/PageHeader";
import { Badge } from "../components/ui/Badge";
import { Button, ButtonLink } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { EmptyState, ErrorState, Skeleton } from "../components/ui/Feedback";
import { Pagination } from "../components/ui/Pagination";
import { useToast } from "../context/ToastContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useFetch } from "../hooks/useFetch";
import { eventService } from "../services/eventService";
import type { EventItem } from "../types";
import { getErrorMessage } from "../utils/errors";
import { formatDateTime, formatPrice } from "../utils/format";

const PAGE_SIZE = 10;

function StatusBadge({ event }: { event: EventItem }) {
  if (event.has_started) return <Badge>Past</Badge>;
  if (event.is_sold_out) return <Badge tone="danger">Sold out</Badge>;
  return <Badge tone="success">On sale</Badge>;
}

export function ManageEventsPage() {
  useDocumentTitle("Manage events");
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [q, setQ] = useState("");
  const { data, loading, error, reload, setData } = useFetch(
    () => eventService.search({ include_past: true, q, page, page_size: PAGE_SIZE }),
    [q, page],
  );
  const [seatsFor, setSeatsFor] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState<EventItem | null>(null);
  const [busy, setBusy] = useState(false);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setQ(searchInput.trim());
  };

  const onSeatsUpdated = (updated: EventItem) =>
    setData((prev) => (prev ? { ...prev, items: prev.items.map((e) => (e.id === updated.id ? updated : e)) } : prev));

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await eventService.remove(deleting.id);
      toast.success(`Deleted “${deleting.name}”.`);
      setDeleting(null);
      if (data && data.items.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (e) {
      toast.error(getErrorMessage(e));
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  };

  const items = data?.items ?? [];

  const actions = (e: EventItem) => (
    <div className="flex flex-wrap gap-2">
      <ButtonLink to={`/admin/events/${e.id}/edit`} variant="secondary" size="sm" aria-label={`Edit ${e.name}`}><Pencil className="h-4 w-4" aria-hidden="true" />Edit</ButtonLink>
      <Button variant="secondary" size="sm" onClick={() => setSeatsFor(e)} aria-label={`Add seats to ${e.name}`}><UserPlus className="h-4 w-4" aria-hidden="true" />Seats</Button>
      <Button variant="ghost" size="sm" className="text-danger hover:bg-danger-soft" onClick={() => setDeleting(e)} aria-label={`Delete ${e.name}`}><Trash2 className="h-4 w-4" aria-hidden="true" />Delete</Button>
    </div>
  );

  return (
    <div className="space-y-8">
      <PageHeader title="Events" description="Create, edit and remove events, and add seats to existing ones." action={<ButtonLink to="/admin/events/new"><Plus className="h-4 w-4" aria-hidden="true" />Add event</ButtonLink>} />

      <form onSubmit={onSearch} role="search" className="flex max-w-xl gap-3">
        <div className="relative flex-1">
          <label htmlFor="admin-search" className="sr-only">Search events by name</label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
          <input id="admin-search" type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search events by name" className="h-11 w-full rounded-md border border-line-strong bg-white pl-10 pr-3 text-base focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20" />
        </div>
        <Button type="submit" variant="secondary">Search</Button>
      </form>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <div className="space-y-3">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : items.length === 0 ? (
        <EmptyState icon={CalendarX2} title="No events found" description={q ? "Try a different search." : "Create your first event to get started."} action={<ButtonLink to="/admin/events/new">Add event</ButtonLink>} />
      ) : (
        <>
          {/* Desktop / tablet: table */}
          <div className="hidden overflow-x-auto rounded-lg border border-line bg-white md:block">
            <table className="w-full min-w-[820px] text-left text-sm">
              <caption className="sr-only">All events</caption>
              <thead className="border-b border-line bg-sand/60 text-xs uppercase tracking-wide text-ink-muted">
                <tr>
                  <th scope="col" className="px-4 py-3">Event</th>
                  <th scope="col" className="px-4 py-3">Date</th>
                  <th scope="col" className="px-4 py-3">Price</th>
                  <th scope="col" className="px-4 py-3">Seats left</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((e) => (
                  <tr key={e.id}>
                    <td className="max-w-[18rem] px-4 py-3">
                      <Link to={`/events/${e.id}`} className="block truncate font-bold hover:text-accent-strong">{e.name}</Link>
                      <p className="truncate text-xs text-ink-muted">{e.event_code} · {e.venue}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDateTime(e.event_date)}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold">{formatPrice(e.ticket_price)}</td>
                    <td className="whitespace-nowrap px-4 py-3">{e.available_seats} / {e.total_seats}</td>
                    <td className="px-4 py-3"><StatusBadge event={e} /></td>
                    <td className="px-4 py-3">{actions(e)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile: cards */}
          <ul className="space-y-4 md:hidden">
            {items.map((e) => (
              <li key={e.id} className="space-y-3 rounded-lg border border-line bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link to={`/events/${e.id}`} className="block font-extrabold leading-snug">{e.name}</Link>
                    <p className="text-xs text-ink-muted">{e.event_code} · {e.venue}</p>
                  </div>
                  <StatusBadge event={e} />
                </div>
                <dl className="grid grid-cols-2 gap-2 text-sm">
                  <div className="col-span-2"><dt className="text-xs text-ink-muted">Date</dt><dd className="font-semibold">{formatDateTime(e.event_date)}</dd></div>
                  <div><dt className="text-xs text-ink-muted">Price</dt><dd className="font-semibold">{formatPrice(e.ticket_price)}</dd></div>
                  <div><dt className="text-xs text-ink-muted">Seats left</dt><dd className="font-semibold">{e.available_seats} / {e.total_seats}</dd></div>
                </dl>
                {actions(e)}
              </li>
            ))}
          </ul>
          <Pagination page={data?.page ?? 1} totalPages={data?.total_pages ?? 1} onChange={setPage} />
        </>
      )}

      <AddSeatsModal event={seatsFor} onClose={() => setSeatsFor(null)} onUpdated={onSeatsUpdated} />
      <ConfirmDialog
        open={deleting !== null}
        title="Delete this event?"
        message={deleting ? `“${deleting.name}” will be removed permanently. Events that already have bookings can't be deleted.` : ""}
        confirmLabel="Delete event"
        cancelLabel="Keep event"
        loading={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}

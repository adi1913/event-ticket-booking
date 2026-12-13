import { useMemo, useState } from "react";
import { CalendarX2 } from "lucide-react";

import { BookingCard } from "../components/bookings/BookingCard";
import { PageHeader } from "../components/common/PageHeader";
import { ButtonLink } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { EmptyState, ErrorState, Skeleton } from "../components/ui/Feedback";
import { useToast } from "../context/ToastContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useFetch } from "../hooks/useFetch";
import { bookingService } from "../services/bookingService";
import type { Booking } from "../types";
import { cn } from "../utils/cn";
import { getErrorMessage } from "../utils/errors";
import { formatDateTime, formatPrice } from "../utils/format";

type Tab = "upcoming" | "past" | "cancelled";

const TABS: Array<{ id: Tab; label: string; empty: string }> = [
  { id: "upcoming", label: "Upcoming", empty: "You have no upcoming bookings." },
  { id: "past", label: "Past", empty: "Events you've attended will show up here." },
  { id: "cancelled", label: "Cancelled", empty: "You haven't cancelled any bookings." },
];

function classify(b: Booking): Tab {
  if (b.booking_status === "cancelled") return "cancelled";
  return new Date(b.event.event_date).getTime() > Date.now() ? "upcoming" : "past";
}

export function MyBookingsPage() {
  useDocumentTitle("My bookings");
  const toast = useToast();
  const { data, loading, error, reload, setData } = useFetch(() => bookingService.mine(), []);
  const [tab, setTab] = useState<Tab>("upcoming");
  const [target, setTarget] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const grouped = useMemo(() => {
    const out: Record<Tab, Booking[]> = { upcoming: [], past: [], cancelled: [] };
    for (const b of data ?? []) out[classify(b)].push(b);
    // Soonest event first for upcoming; most recent first for the rest.
    out.upcoming.sort((a, b) => a.event.event_date.localeCompare(b.event.event_date));
    out.past.sort((a, b) => b.event.event_date.localeCompare(a.event.event_date));
    return out;
  }, [data]);

  const confirmCancel = async () => {
    if (!target) return;
    setCancelling(true);
    try {
      const updated = await bookingService.cancel(target.id);
      setData((prev) => (prev ? prev.map((b) => (b.id === updated.id ? updated : b)) : prev));
      toast.success(`Booking ${updated.booking_reference} cancelled. ${updated.tickets} seat${updated.tickets > 1 ? "s" : ""} released.`);
      setTarget(null);
    } catch (e) {
      toast.error(getErrorMessage(e));
      setTarget(null);
      reload(); // the booking may have changed (e.g. the event just started)
    } finally {
      setCancelling(false);
    }
  };

  const current = TABS.find((t) => t.id === tab)!;
  const list = grouped[tab];

  return (
    <div className="page-container space-y-8 py-10 sm:py-14">
      <PageHeader title="My bookings" description="Your tickets, past and present." />

      <div role="tablist" aria-label="Booking status" className="flex gap-6 border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls="bookings-panel"
            onClick={() => setTab(t.id)}
            className={cn("flex h-12 items-center gap-2 border-b-2 text-sm font-bold", tab === t.id ? "border-accent text-ink" : "border-transparent text-ink-muted hover:text-ink")}
          >
            {t.label}
            <span className="rounded-full bg-sand px-2 py-0.5 text-xs">{grouped[t.id].length}</span>
          </button>
        ))}
      </div>

      <div id="bookings-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="space-y-4">
        {error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading ? (
          Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-36 w-full" />)
        ) : list.length === 0 ? (
          <EmptyState
            icon={CalendarX2}
            title={current.empty}
            action={tab === "upcoming" ? <ButtonLink to="/events">Find an event</ButtonLink> : undefined}
          />
        ) : (
          list.map((b) => <BookingCard key={b.id} booking={b} onCancel={setTarget} />)
        )}
      </div>

      <ConfirmDialog
        open={target !== null}
        title="Cancel this booking?"
        message={target ? `${target.tickets} ticket${target.tickets > 1 ? "s" : ""} for ${target.event.name} on ${formatDateTime(target.event.event_date)} (${formatPrice(target.total_price)}). Your seats will be released.` : ""}
        confirmLabel="Yes, cancel booking"
        loading={cancelling}
        onConfirm={confirmCancel}
        onCancel={() => setTarget(null)}
      />
    </div>
  );
}

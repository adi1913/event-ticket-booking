import { Link } from "react-router-dom";
import { CalendarDays, MapPin } from "lucide-react";

import type { Booking } from "../../types";
import { formatDateTime, formatPrice } from "../../utils/format";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { EventCover } from "../events/EventCover";

function statusBadge(b: Booking) {
  if (b.booking_status === "cancelled") return <Badge tone="danger">Cancelled</Badge>;
  if (b.can_cancel) return <Badge tone="success">Confirmed</Badge>;
  return <Badge>Attended / past</Badge>;
}

export function BookingCard({ booking, onCancel }: { booking: Booking; onCancel: (b: Booking) => void }) {
  const { event } = booking;
  return (
    <article className="overflow-hidden rounded-lg border border-line bg-white shadow-card">
      <div className="flex flex-col sm:flex-row">
        <div className="aspect-[16/7] w-full shrink-0 overflow-hidden bg-sand sm:aspect-auto sm:w-44">
          <EventCover name={event.name} category={event.category} imageUrl={event.image_url} compact />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {statusBadge(booking)}
              <span className="text-xs font-semibold tracking-wide text-ink-muted">{booking.booking_reference}</span>
            </div>
            <h3 className="text-lg font-extrabold leading-snug tracking-tight">
              <Link to={`/events/${event.id}`} className="hover:text-accent-strong">{event.name}</Link>
            </h3>
            <p className="flex items-center gap-1.5 text-sm text-ink-soft"><CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />{formatDateTime(event.event_date)}</p>
            <p className="flex items-center gap-1.5 text-sm text-ink-muted"><MapPin className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="truncate">{event.venue}</span></p>
          </div>
          <div className="flex items-end justify-between gap-4 lg:flex-col lg:items-end">
            <dl className="text-sm lg:text-right">
              <div className="flex gap-1.5 lg:justify-end"><dt className="text-ink-muted">Tickets</dt><dd className="font-bold">{booking.tickets}</dd></div>
              <div className="mt-0.5 text-xl font-extrabold"><dt className="sr-only">Total</dt><dd>{formatPrice(booking.total_price)}</dd></div>
              <div className="text-xs text-ink-muted"><dt className="sr-only">Booked on</dt><dd>Booked {formatDateTime(booking.booked_at)}</dd></div>
            </dl>
            {booking.can_cancel && (
              <Button variant="secondary" size="sm" onClick={() => onCancel(booking)} aria-label={`Cancel booking ${booking.booking_reference}`}>
                Cancel
              </Button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

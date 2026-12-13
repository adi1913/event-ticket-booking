import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Minus, Plus } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { validateQuantity } from "../../schemas/event";
import { eventService } from "../../services/eventService";
import type { EventItem } from "../../types";
import { availabilityLabel, availabilityOf } from "../../utils/eventState";
import { formatPrice, toNumber } from "../../utils/format";
import { getErrorMessage } from "../../utils/errors";
import { Button } from "../ui/Button";

const MAX_PER_BOOKING = 100;

interface BookingPanelProps {
  event: EventItem;
  /** Called after any attempt so the page can show fresh seat numbers. */
  onChanged: () => void;
}

export function BookingPanel({ event, onChanged }: BookingPanelProps) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [qty, setQty] = useState("1");
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const state = availabilityOf(event);
  const bookable = state === "available" || state === "low";
  const maxQty = Math.min(event.available_seats, MAX_PER_BOOKING);
  const parsed = qty.trim() === "" ? NaN : Number(qty);
  const validation = bookable ? validateQuantity(parsed, maxQty) : null;
  const total = validation ? 0 : Math.round(toNumber(event.ticket_price) * parsed * 100) / 100;

  const step = (delta: number) => {
    const base = Number.isFinite(parsed) ? Math.trunc(parsed) : 1;
    setQty(String(Math.min(Math.max(base + delta, 1), maxQty)));
    setTouched(true);
  };

  const book = async () => {
    setTouched(true);
    if (!user) {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }
    if (validation) return;
    setSubmitting(true);
    setServerError(null);
    try {
      const booking = await eventService.book(event.id, parsed);
      toast.success(`Booked ${booking.tickets} ticket${booking.tickets > 1 ? "s" : ""}. Reference ${booking.booking_reference}.`);
      navigate("/bookings");
    } catch (e) {
      const message = getErrorMessage(e);
      setServerError(message);
      toast.error(message);
      onChanged(); // seat numbers may have changed under us
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-labelledby="booking-heading" className="rounded-lg border border-line bg-white p-5 shadow-card sm:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="booking-heading" className="text-title">Tickets</h2>
        <p className="text-2xl font-extrabold">{formatPrice(event.ticket_price)}</p>
      </div>
      <p className={`mt-1 text-sm font-medium ${state === "low" ? "text-warning" : "text-ink-muted"}`}>{availabilityLabel(event)}</p>

      {!bookable ? (
        <p role="status" className="mt-5 rounded-md bg-sand p-4 text-sm font-medium text-ink-soft">
          {state === "sold_out" ? "This event is sold out." : "Booking is closed because this event has already started."}
        </p>
      ) : (
        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="ticket-qty" className="mb-1.5 block text-sm font-semibold">Number of tickets</label>
            <div className="flex items-center gap-2">
              <button type="button" aria-label="Decrease tickets" onClick={() => step(-1)} className="flex h-11 w-11 items-center justify-center rounded-md border border-line-strong hover:bg-sand disabled:opacity-40" disabled={submitting}>
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <input
                id="ticket-qty"
                inputMode="numeric"
                value={qty}
                onChange={(e) => {
                  setQty(e.target.value);
                  setTouched(true);
                  setServerError(null);
                }}
                aria-invalid={touched && validation ? true : undefined}
                aria-describedby={touched && validation ? "qty-error" : undefined}
                className="h-11 w-full min-w-0 rounded-md border border-line-strong bg-white text-center text-lg font-bold focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
              />
              <button type="button" aria-label="Increase tickets" onClick={() => step(1)} className="flex h-11 w-11 items-center justify-center rounded-md border border-line-strong hover:bg-sand disabled:opacity-40" disabled={submitting}>
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {touched && validation && (
              <p id="qty-error" role="alert" className="mt-1.5 text-xs font-medium text-danger">{validation}</p>
            )}
          </div>

          <dl className="flex items-baseline justify-between border-t border-line pt-4">
            <dt className="text-sm font-semibold text-ink-soft">Total</dt>
            <dd className="text-2xl font-extrabold" aria-live="polite">{validation ? "—" : formatPrice(total)}</dd>
          </dl>

          {serverError && <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm font-medium text-danger">{serverError}</p>}

          <Button size="lg" fullWidth loading={submitting} disabled={Boolean(user && validation)} onClick={book}>
            {user ? "Book tickets" : "Log in to book"}
          </Button>
        </div>
      )}
    </section>
  );
}

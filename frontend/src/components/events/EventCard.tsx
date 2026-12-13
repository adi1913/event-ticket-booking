import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";

import type { EventItem } from "../../types";
import { availabilityLabel, availabilityOf } from "../../utils/eventState";
import { capitalize, formatPrice, formatShortDate, formatTime } from "../../utils/format";
import { Badge } from "../ui/Badge";
import { Skeleton } from "../ui/Feedback";
import { EventCover } from "./EventCover";

export function EventCard({ event }: { event: EventItem }) {
  const state = availabilityOf(event);
  const cta = state === "sold_out" ? "Sold out" : state === "started" ? "Event started" : "Book tickets";
  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-line bg-white shadow-card transition-shadow hover:shadow-pop">
      <Link to={`/events/${event.id}`} className="flex flex-1 flex-col rounded-lg focus-visible:outline-2">
        <div className="relative aspect-[16/10] overflow-hidden bg-sand">
          <div className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]">
            <EventCover name={event.name} category={event.category} imageUrl={event.image_url} />
          </div>
          <Badge className="absolute left-3 top-3 bg-white/95 text-ink">{capitalize(event.category)}</Badge>
          {state === "low" && <Badge tone="warning" className="absolute right-3 top-3">{availabilityLabel(event)}</Badge>}
          {state === "sold_out" && <Badge tone="danger" className="absolute right-3 top-3">Sold out</Badge>}
        </div>
        <div className="flex flex-1 flex-col p-4">
          <p className="eyebrow !text-accent-strong">
            {formatShortDate(event.event_date)} · {formatTime(event.event_date)}
          </p>
          <h3 className="mt-1.5 line-clamp-2 text-lg font-extrabold leading-snug tracking-tight">{event.name}</h3>
          <p className="mt-1.5 flex items-start gap-1.5 text-sm text-ink-muted">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="line-clamp-1">{event.venue}</span>
          </p>
          <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-4 mt-4">
            <div>
              <p className="text-lg font-extrabold">{formatPrice(event.ticket_price)}</p>
              <p className="text-xs text-ink-muted">{state === "available" || state === "low" ? availabilityLabel(event) : "No longer available"}</p>
            </div>
            <span className={state === "available" || state === "low" ? "text-sm font-bold text-accent-strong" : "text-sm font-bold text-ink-muted"}>{cta}</span>
          </div>
        </div>
      </Link>
    </article>
  );
}

export function EventCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-white" aria-hidden="true">
      <Skeleton className="aspect-[16/10] w-full rounded-none" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="mt-6 h-8 w-full" />
      </div>
    </div>
  );
}

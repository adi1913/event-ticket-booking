import { Link } from "react-router-dom";
import { ArrowRight, MapPin } from "lucide-react";

import type { EventItem } from "../../types";
import { cn } from "../../utils/cn";
import { capitalize, formatDateTime, formatPrice } from "../../utils/format";
import { EventCover } from "./EventCover";

/** Editorial layout for the featured section: one large lead story plus compact side stories. */
export function FeatureCard({ event, variant }: { event: EventItem; variant: "lead" | "side" }) {
  const lead = variant === "lead";
  return (
    <Link
      to={`/events/${event.id}`}
      className={cn("group flex overflow-hidden rounded-lg border border-line bg-white shadow-card transition-shadow hover:shadow-pop", lead ? "flex-col" : "flex-row sm:flex-col lg:flex-row")}
    >
      <div className={cn("shrink-0 overflow-hidden bg-sand", lead ? "aspect-[16/9] w-full" : "aspect-square w-32 sm:aspect-[16/9] sm:w-full lg:aspect-square lg:w-40")}>
        <EventCover name={event.name} category={event.category} imageUrl={event.image_url} />
      </div>
      <div className={cn("flex min-w-0 flex-1 flex-col", lead ? "p-5 sm:p-6" : "p-4")}>
        <p className="eyebrow !text-accent-strong">{capitalize(event.category)}</p>
        <h3 className={cn("mt-1.5 font-extrabold tracking-tight", lead ? "text-headline" : "line-clamp-2 text-lg leading-snug")}>{event.name}</h3>
        <p className="mt-2 text-sm font-medium text-ink-soft">{formatDateTime(event.event_date)}</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-muted">
          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{event.venue}</span>
        </p>
        <div className="mt-auto flex items-center justify-between pt-4">
          <span className="font-extrabold">{formatPrice(event.ticket_price)}</span>
          <span className="inline-flex items-center gap-1 text-sm font-bold text-accent-strong">
            Details <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}

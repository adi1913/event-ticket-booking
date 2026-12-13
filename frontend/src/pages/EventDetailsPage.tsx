import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, Clock, Hash, MapPin, Users } from "lucide-react";

import { BookingPanel } from "../components/events/BookingPanel";
import { EventCover } from "../components/events/EventCover";
import { Badge } from "../components/ui/Badge";
import { ButtonLink } from "../components/ui/Button";
import { ErrorState, Skeleton } from "../components/ui/Feedback";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useFetch } from "../hooks/useFetch";
import { eventService } from "../services/eventService";
import { capitalize, formatDate, formatTime } from "../utils/format";

export function EventDetailsPage() {
  const { id } = useParams();
  const eventId = Number(id);
  const valid = Number.isInteger(eventId) && eventId > 0;
  const { data: event, loading, error, reload } = useFetch(() => (valid ? eventService.get(eventId) : Promise.reject(new Error("Event not found"))), [eventId]);
  useDocumentTitle(event?.name ?? "Event");

  if (loading && !event) {
    return (
      <div className="page-container space-y-6 py-10" aria-busy="true">
        <Skeleton className="aspect-[21/9] w-full" />
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  if (error || !event) {
    return (
      <div className="page-container py-16">
        <ErrorState title="Event unavailable" message={error ?? "Event not found"} onRetry={valid ? reload : undefined} />
        <div className="mt-6 text-center"><ButtonLink to="/events" variant="secondary">Back to all events</ButtonLink></div>
      </div>
    );
  }

  const facts = [
    { icon: CalendarDays, label: "Date", value: formatDate(event.event_date) },
    { icon: Clock, label: "Time", value: formatTime(event.event_date) },
    { icon: MapPin, label: "Venue", value: event.venue },
    { icon: Users, label: "Seats", value: `${event.available_seats} of ${event.total_seats} available` },
    { icon: Hash, label: "Event code", value: event.event_code },
  ];

  return (
    <div className="page-container py-6 sm:py-10">
      <Link to="/events" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All events
      </Link>

      <div className="mt-4 aspect-[16/9] overflow-hidden rounded-lg bg-sand sm:aspect-[21/9]">
        <EventCover name={event.name} category={event.category} imageUrl={event.image_url} alt={event.name} />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px] lg:gap-12">
        <div>
          <Badge tone="accent">{capitalize(event.category)}</Badge>
          <h1 className="mt-3 text-headline">{event.name}</h1>
          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            {facts.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-start gap-3">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs font-bold uppercase tracking-wide text-ink-muted">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
          <section className="mt-10" aria-labelledby="about-heading">
            <h2 id="about-heading" className="text-title">About this event</h2>
            <p className="mt-3 max-w-prose whitespace-pre-line leading-relaxed text-ink-soft">{event.description || "No description has been added for this event yet."}</p>
          </section>
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <BookingPanel event={event} onChanged={reload} />
        </aside>
      </div>
    </div>
  );
}

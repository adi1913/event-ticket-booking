import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CalendarDays, MapPin, Search } from "lucide-react";

import { EventCard, EventCardSkeleton } from "../components/events/EventCard";
import { EventCover } from "../components/events/EventCover";
import { FeatureCard } from "../components/events/FeatureCard";
import { ButtonLink } from "../components/ui/Button";
import { EmptyState, ErrorState, Skeleton } from "../components/ui/Feedback";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useFetch } from "../hooks/useFetch";
import { eventService } from "../services/eventService";
import type { EventItem } from "../types";
import { CATEGORIES } from "../utils/categories";
import { capitalize, formatDateTime, formatPrice, formatShortDate } from "../utils/format";
import { CalendarX2 } from "lucide-react";

const bookedShare = (e: EventItem) => (e.total_seats === 0 ? 0 : 1 - e.available_seats / e.total_seats);

function SectionHeading({ eyebrow, title, to }: { eyebrow: string; title: string; to?: string }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="mt-1 text-headline">{title}</h2>
      </div>
      {to && (
        <Link to={to} className="hidden items-center gap-1 text-sm font-bold text-accent-strong hover:underline sm:inline-flex">
          View all <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

export function LandingPage() {
  useDocumentTitle("Live events & tickets");
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const { data, loading, error, reload } = useFetch(() => eventService.search({ page_size: 24 }), []);

  const events = useMemo(() => data?.items ?? [], [data]);
  const featured = events.slice(0, 3);
  const trending = useMemo(
    () => events.filter((e) => !e.is_sold_out).sort((a, b) => bookedShare(b) - bookedShare(a)).slice(0, 4),
    [events],
  );
  const upcoming = events.slice(3, 11);
  const next = events[0];

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    navigate(query.trim() ? `/events?q=${encodeURIComponent(query.trim())}` : "/events");
  };

  return (
    <>
      <section className="border-b border-line">
        <div className="page-container grid gap-10 py-12 sm:py-16 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:gap-16 lg:py-20">
          <div>
            <p className="eyebrow !text-accent-strong">Live events</p>
            <h1 className="mt-3 text-display">Find your next night out.</h1>
            <p className="mt-5 max-w-xl text-lg text-ink-soft">Concerts, theatre, sport and conferences. Search, pick your seats and book in a few taps.</p>
            <form onSubmit={onSearch} role="search" className="mt-8 flex max-w-xl flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <label htmlFor="hero-search" className="sr-only">Search events</label>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
                <input
                  id="hero-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by event name"
                  className="h-12 w-full rounded-md border border-line-strong bg-white pl-10 pr-3 text-base focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
                />
              </div>
              <button type="submit" className="h-12 rounded-md bg-accent px-6 text-sm font-semibold text-white hover:bg-accent-strong">Search</button>
            </form>
            <div className="mt-5 flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <Link key={c} to={`/events?category=${c}`} className="rounded-full border border-line-strong bg-white px-4 py-2 text-sm font-semibold text-ink-soft hover:border-ink">
                  {capitalize(c)}
                </Link>
              ))}
            </div>
          </div>

          <div>
            {loading ? (
              <Skeleton className="aspect-[4/5] w-full max-w-md lg:ml-auto" />
            ) : next ? (
              <Link to={`/events/${next.id}`} className="group block max-w-md overflow-hidden rounded-lg border border-line bg-white shadow-pop lg:ml-auto">
                <div className="aspect-[16/11] overflow-hidden bg-sand">
                  <EventCover name={next.name} category={next.category} imageUrl={next.image_url} />
                </div>
                <div className="relative border-t border-dashed border-line-strong p-5">
                  <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-paper" aria-hidden="true" />
                  <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-paper" aria-hidden="true" />
                  <p className="eyebrow !text-accent-strong">Next up</p>
                  <h2 className="mt-1 text-xl font-extrabold leading-snug tracking-tight">{next.name}</h2>
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-soft"><CalendarDays className="h-4 w-4" aria-hidden="true" />{formatDateTime(next.event_date)}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-muted"><MapPin className="h-4 w-4" aria-hidden="true" /><span className="truncate">{next.venue}</span></p>
                  <p className="mt-4 text-lg font-extrabold">{formatPrice(next.ticket_price)}</p>
                </div>
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      <div className="page-container space-y-20 pt-14 sm:pt-20">
        {error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }, (_, i) => <EventCardSkeleton key={i} />)}</div>
        ) : events.length === 0 ? (
          <EmptyState icon={CalendarX2} title="No upcoming events yet" description="Check back soon, new events are added regularly." />
        ) : (
          <>
            <section aria-labelledby="featured-heading">
              <h2 id="featured-heading" className="sr-only">Featured events</h2>
              <SectionHeading eyebrow="Featured" title="Coming up soon" to="/events" />
              <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2"><FeatureCard event={featured[0]} variant="lead" /></div>
                <div className="grid content-start gap-6">
                  {featured.slice(1).map((e) => <FeatureCard key={e.id} event={e} variant="side" />)}
                </div>
              </div>
            </section>

            {trending.length > 0 && (
              <section aria-labelledby="trending-heading">
                <div className="mb-6">
                  <p className="eyebrow">Selling fast</p>
                  <h2 id="trending-heading" className="mt-1 text-headline">Trending now</h2>
                  <p className="mt-1 text-sm text-ink-muted">Ranked by the share of seats already booked.</p>
                </div>
                <ol className="divide-y divide-line rounded-lg border border-line bg-white">
                  {trending.map((e, i) => (
                    <li key={e.id}>
                      <Link to={`/events/${e.id}`} className="flex items-center gap-4 p-4 hover:bg-sand/50 sm:gap-6 sm:p-5">
                        <span className="w-8 shrink-0 text-3xl font-extrabold tracking-tighter text-line-strong sm:w-12 sm:text-4xl" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md bg-sand sm:h-16 sm:w-24">
                          <EventCover name={e.name} category={e.category} imageUrl={e.image_url} compact />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-extrabold">{e.name}</p>
                          <p className="truncate text-sm text-ink-muted">{formatShortDate(e.event_date)} · {e.venue}</p>
                        </div>
                        <div className="hidden w-32 sm:block">
                          <p className="text-right text-xs font-semibold text-ink-muted">{Math.round(bookedShare(e) * 100)}% booked</p>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sand" aria-hidden="true">
                            <div className="h-full bg-accent" style={{ width: `${Math.round(bookedShare(e) * 100)}%` }} />
                          </div>
                        </div>
                        <span className="shrink-0 font-extrabold">{formatPrice(e.ticket_price)}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {upcoming.length > 0 && (
              <section aria-labelledby="upcoming-heading">
                <h2 id="upcoming-heading" className="sr-only">Upcoming events</h2>
                <SectionHeading eyebrow="Upcoming" title="More to explore" to="/events" />
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {upcoming.map((e) => <EventCard key={e.id} event={e} />)}
                </div>
                <div className="mt-8 text-center sm:hidden"><ButtonLink to="/events" variant="secondary">Browse all events</ButtonLink></div>
              </section>
            )}
          </>
        )}
      </div>
    </>
  );
}

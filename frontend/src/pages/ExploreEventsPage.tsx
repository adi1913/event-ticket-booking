import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SearchX } from "lucide-react";

import { EventCard, EventCardSkeleton } from "../components/events/EventCard";
import { EventFiltersBar, type AdvancedFilters } from "../components/events/EventFiltersBar";
import { PageHeader } from "../components/common/PageHeader";
import { Button } from "../components/ui/Button";
import { EmptyState, ErrorState } from "../components/ui/Feedback";
import { Pagination } from "../components/ui/Pagination";
import { useDebounce } from "../hooks/useDebounce";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useFetch } from "../hooks/useFetch";
import { eventService } from "../services/eventService";
import type { EventFilters, EventSort } from "../types";
import { endOfDayISO, startOfDayISO } from "../utils/format";

const PAGE_SIZE = 9;

export function ExploreEventsPage() {
  useDocumentTitle("Explore events");
  const [params, setParams] = useSearchParams();

  // The URL is the single source of truth, so filtered views can be shared and survive refresh.
  const q = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const sort = (params.get("sort") as EventSort | null) ?? "upcoming";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const advanced: AdvancedFilters = {
    venue: params.get("venue") ?? "",
    date_from: params.get("date_from") ?? "",
    date_to: params.get("date_to") ?? "",
    min_price: params.get("min_price") ?? "",
    max_price: params.get("max_price") ?? "",
  };

  const update = (changes: Record<string, string>, opts: { keepPage?: boolean; replace?: boolean } = {}) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (!opts.keepPage) next.delete("page");
    setParams(next, { replace: opts.replace });
  };

  const [search, setSearch] = useState(q);
  const debouncedSearch = useDebounce(search, 350);
  useEffect(() => {
    if (debouncedSearch.trim() !== q) update({ q: debouncedSearch.trim() }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const paramString = params.toString();
  const filters: EventFilters = useMemo(
    () => ({
      q,
      category,
      venue: advanced.venue,
      date_from: advanced.date_from ? startOfDayISO(advanced.date_from) : undefined,
      date_to: advanced.date_to ? endOfDayISO(advanced.date_to) : undefined,
      min_price: advanced.min_price,
      max_price: advanced.max_price,
      sort,
      page,
      page_size: PAGE_SIZE,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [paramString],
  );
  const { data, loading, error, reload } = useFetch(() => eventService.search(filters), [filters]);

  const hasFilters = Boolean(q || category || Object.values(advanced).some(Boolean));
  const clearAll = () => {
    setSearch("");
    setParams(new URLSearchParams(), { replace: false });
  };

  return (
    <div className="page-container space-y-8 py-10 sm:py-14">
      <PageHeader title="Explore events" description="Search by name, then narrow by category, venue, date or price." />
      <EventFiltersBar
        search={search}
        onSearchChange={setSearch}
        category={category}
        onCategoryChange={(c) => update({ category: c })}
        sort={sort}
        onSortChange={(s) => update({ sort: s === "upcoming" ? "" : s })}
        advanced={advanced}
        onAdvancedApply={(v) => update({ ...v })}
      />

      <div aria-live="polite" className="text-sm font-semibold text-ink-muted">
        {!loading && !error && data && `${data.total} event${data.total === 1 ? "" : "s"} found`}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <EventCardSkeleton key={i} />)}</div>
      ) : data && data.items.length > 0 ? (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{data.items.map((e) => <EventCard key={e.id} event={e} />)}</div>
          <Pagination page={data.page} totalPages={data.total_pages} onChange={(p) => update({ page: String(p) }, { keepPage: true })} />
        </>
      ) : (
        <EmptyState
          icon={SearchX}
          title="No events match"
          description={hasFilters ? "Try a different search or remove some filters." : "There are no upcoming events right now."}
          action={hasFilters ? <Button variant="secondary" onClick={clearAll}>Clear all filters</Button> : undefined}
        />
      )}
    </div>
  );
}


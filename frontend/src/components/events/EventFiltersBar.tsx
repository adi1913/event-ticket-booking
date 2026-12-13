import { useState, type FormEvent } from "react";
import { Search, SlidersHorizontal } from "lucide-react";

import type { EventSort } from "../../types";
import { CATEGORIES } from "../../utils/categories";
import { cn } from "../../utils/cn";
import { capitalize } from "../../utils/format";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";

export interface AdvancedFilters {
  venue: string;
  date_from: string;
  date_to: string;
  min_price: string;
  max_price: string;
}

export const EMPTY_ADVANCED: AdvancedFilters = { venue: "", date_from: "", date_to: "", min_price: "", max_price: "" };

interface FiltersBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  category: string;
  onCategoryChange: (value: string) => void;
  sort: EventSort;
  onSortChange: (value: EventSort) => void;
  advanced: AdvancedFilters;
  onAdvancedApply: (values: AdvancedFilters) => void;
}

export function EventFiltersBar(props: FiltersBarProps) {
  const { search, onSearchChange, category, onCategoryChange, sort, onSortChange, advanced, onAdvancedApply } = props;
  const [open, setOpen] = useState(false);
  const activeCount = Object.values(advanced).filter(Boolean).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor="event-search" className="sr-only">Search events by name</label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
          <input
            id="event-search"
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search events by name"
            className="h-12 w-full rounded-md border border-line-strong bg-white pl-10 pr-3 text-base focus-visible:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
          />
        </div>
        <div className="flex gap-3">
          <div className="min-w-0 flex-1 sm:w-48 sm:flex-none">
            <Select label="Sort by" hideLabel value={sort} onChange={(e) => onSortChange(e.target.value as EventSort)} className="h-12">
              <option value="upcoming">Upcoming first</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
            </Select>
          </div>
          <Button variant="secondary" className="h-12" aria-expanded={open} aria-controls="advanced-filters" onClick={() => setOpen((o) => !o)}>
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filters{activeCount > 0 && <span className="rounded-full bg-accent px-1.5 text-xs text-white">{activeCount}</span>}
          </Button>
        </div>
      </div>

      <div role="group" aria-label="Category" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {["", ...CATEGORIES].map((c) => {
          const active = category.toLowerCase() === c;
          return (
            <button
              key={c || "all"}
              type="button"
              aria-pressed={active}
              onClick={() => onCategoryChange(c)}
              className={cn(
                "h-10 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors",
                active ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink-soft hover:border-ink",
              )}
            >
              {c ? capitalize(c) : "All"}
            </button>
          );
        })}
      </div>

      {open && <AdvancedPanel key={JSON.stringify(advanced)} values={advanced} onApply={onAdvancedApply} />}
    </div>
  );
}

function AdvancedPanel({ values, onApply }: { values: AdvancedFilters; onApply: (v: AdvancedFilters) => void }) {
  const [draft, setDraft] = useState(values);
  const [error, setError] = useState<string | null>(null);
  const set = (key: keyof AdvancedFilters) => (e: { target: { value: string } }) => setDraft((d) => ({ ...d, [key]: e.target.value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (draft.date_from && draft.date_to && draft.date_from > draft.date_to) return setError("The start date must be on or before the end date.");
    if (draft.min_price && draft.max_price && Number(draft.min_price) > Number(draft.max_price)) return setError("The minimum price can't be higher than the maximum.");
    setError(null);
    onApply(draft);
  };

  return (
    <form id="advanced-filters" onSubmit={submit} className="animate-rise-in rounded-lg border border-line bg-white p-4 sm:p-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Input label="Venue" value={draft.venue} onChange={set("venue")} placeholder="e.g. Stadium" />
        <Input label="From date" type="date" value={draft.date_from} onChange={set("date_from")} />
        <Input label="To date" type="date" value={draft.date_to} onChange={set("date_to")} />
        <Input label="Min price (₹)" type="number" inputMode="decimal" min={0} value={draft.min_price} onChange={set("min_price")} />
        <Input label="Max price (₹)" type="number" inputMode="decimal" min={0} value={draft.max_price} onChange={set("max_price")} />
      </div>
      {error && <p role="alert" className="mt-3 text-sm font-medium text-danger">{error}</p>}
      <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={() => { setError(null); onApply(EMPTY_ADVANCED); }}>Clear filters</Button>
        <Button type="submit">Apply filters</Button>
      </div>
    </form>
  );
}

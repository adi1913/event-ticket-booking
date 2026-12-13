import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { CATEGORIES } from "../../utils/categories";
import { eventFormSchema, type EventFormValues } from "../../schemas/event";
import type { EventPayload, EventUpdatePayload } from "../../types";
import { fromDateTimeLocal } from "../../utils/format";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Textarea } from "../ui/Textarea";

export const EMPTY_EVENT_VALUES: EventFormValues = {
  event_code: "",
  name: "",
  description: "",
  venue: "",
  category: "concert",
  event_date: "",
  ticket_price: "",
  total_seats: "",
  image_url: "",
};

export function toCreatePayload(v: EventFormValues): EventPayload {
  return {
    event_code: v.event_code.trim(),
    name: v.name.trim(),
    description: v.description.trim(),
    venue: v.venue.trim(),
    category: v.category.trim().toLowerCase(),
    event_date: fromDateTimeLocal(v.event_date),
    ticket_price: v.ticket_price.trim(),
    total_seats: Number(v.total_seats),
    image_url: v.image_url.trim() || null,
  };
}

export function toUpdatePayload(v: EventFormValues): EventUpdatePayload {
  const { total_seats: _ignored, ...rest } = toCreatePayload(v);
  void _ignored;
  return rest;
}

interface EventFormProps {
  mode: "create" | "edit";
  defaultValues: EventFormValues;
  submitting: boolean;
  serverError?: string | null;
  onSubmit: (values: EventFormValues) => void;
  onCancel: () => void;
}

export function EventForm({ mode, defaultValues, submitting, serverError, onSubmit, onCancel }: EventFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EventFormValues>({ resolver: zodResolver(eventFormSchema), defaultValues });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      {serverError && (
        <p role="alert" className="rounded-md bg-danger-soft p-3 text-sm font-medium text-danger">
          {serverError}
        </p>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Event name" error={errors.name?.message} {...register("name")} className="" />
        <Input label="Event code" hint="Unique, e.g. MUS-0042" error={errors.event_code?.message} {...register("event_code")} autoCapitalize="characters" />
        <Input label="Category" list="category-options" error={errors.category?.message} {...register("category")} />
        <datalist id="category-options">
          {CATEGORIES.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        <Input label="Venue" error={errors.venue?.message} {...register("venue")} />
        <Input label="Date and time" type="datetime-local" error={errors.event_date?.message} {...register("event_date")} />
        <Input label="Ticket price (₹)" inputMode="decimal" hint="Use 0 for a free event" error={errors.ticket_price?.message} {...register("ticket_price")} />
        <Input
          label="Total seats"
          inputMode="numeric"
          readOnly={mode === "edit"}
          hint={mode === "edit" ? "To change capacity, use “Add seats” on the events list." : undefined}
          error={errors.total_seats?.message}
          {...register("total_seats")}
        />
        <Input label="Image URL (optional)" type="url" placeholder="https://…" error={errors.image_url?.message} {...register("image_url")} />
      </div>
      <Textarea label="Description" rows={5} error={errors.description?.message} {...register("description")} />
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={submitting}>Cancel</Button>
        <Button type="submit" loading={submitting}>{mode === "create" ? "Create event" : "Save changes"}</Button>
      </div>
    </form>
  );
}

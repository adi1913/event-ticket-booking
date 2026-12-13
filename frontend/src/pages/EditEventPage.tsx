import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { EventForm, toUpdatePayload } from "../components/admin/EventForm";
import { PageHeader } from "../components/common/PageHeader";
import { ButtonLink } from "../components/ui/Button";
import { ErrorState, Skeleton } from "../components/ui/Feedback";
import { useToast } from "../context/ToastContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useFetch } from "../hooks/useFetch";
import type { EventFormValues } from "../schemas/event";
import { eventService } from "../services/eventService";
import { getErrorMessage } from "../utils/errors";
import { toDateTimeLocal } from "../utils/format";

export function EditEventPage() {
  useDocumentTitle("Edit event");
  const { id } = useParams();
  const eventId = Number(id);
  const navigate = useNavigate();
  const toast = useToast();
  const { data: event, loading, error, reload } = useFetch(() => eventService.get(eventId), [eventId]);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const onSubmit = async (values: EventFormValues) => {
    setSubmitting(true);
    setServerError(null);
    try {
      const updated = await eventService.update(eventId, toUpdatePayload(values));
      toast.success(`Saved changes to “${updated.name}”.`);
      navigate("/admin/events");
    } catch (e) {
      setServerError(getErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  if (error) {
    return (
      <div className="space-y-4">
        <ErrorState message={error} onRetry={reload} />
        <div className="text-center"><ButtonLink to="/admin/events" variant="secondary">Back to events</ButtonLink></div>
      </div>
    );
  }
  if (loading || !event) return <div className="max-w-3xl space-y-4" aria-busy="true"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-96 w-full" /></div>;

  const defaults: EventFormValues = {
    event_code: event.event_code,
    name: event.name,
    description: event.description,
    venue: event.venue,
    category: event.category,
    event_date: toDateTimeLocal(event.event_date),
    ticket_price: event.ticket_price,
    total_seats: String(event.total_seats),
    image_url: event.image_url ?? "",
  };

  return (
    <div className="max-w-3xl space-y-8">
      <PageHeader title="Edit event" description={`${event.event_code} · ${event.available_seats} of ${event.total_seats} seats available`} />
      <EventForm mode="edit" defaultValues={defaults} submitting={submitting} serverError={serverError} onSubmit={onSubmit} onCancel={() => navigate("/admin/events")} />
    </div>
  );
}

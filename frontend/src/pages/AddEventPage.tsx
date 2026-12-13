import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { EMPTY_EVENT_VALUES, EventForm, toCreatePayload } from "../components/admin/EventForm";
import { PageHeader } from "../components/common/PageHeader";
import { useToast } from "../context/ToastContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import type { EventFormValues } from "../schemas/event";
import { eventService } from "../services/eventService";
import { getErrorMessage } from "../utils/errors";

export function AddEventPage() {
  useDocumentTitle("Add event");
  const navigate = useNavigate();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const onSubmit = async (values: EventFormValues) => {
    setSubmitting(true);
    setServerError(null);
    try {
      const created = await eventService.create(toCreatePayload(values));
      toast.success(`Created “${created.name}”.`);
      navigate("/admin/events");
    } catch (e) {
      setServerError(getErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-8">
      <PageHeader title="Add event" description="Seats available start equal to total seats." />
      <EventForm mode="create" defaultValues={EMPTY_EVENT_VALUES} submitting={submitting} serverError={serverError} onSubmit={onSubmit} onCancel={() => navigate("/admin/events")} />
    </div>
  );
}

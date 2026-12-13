import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useToast } from "../../context/ToastContext";
import { addSeatsSchema, type AddSeatsForm } from "../../schemas/event";
import { eventService } from "../../services/eventService";
import type { EventItem } from "../../types";
import { getErrorMessage } from "../../utils/errors";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Modal } from "../ui/Modal";

interface AddSeatsModalProps {
  event: EventItem | null;
  onClose: () => void;
  onUpdated: (event: EventItem) => void;
}

export function AddSeatsModal({ event, onClose, onUpdated }: AddSeatsModalProps) {
  return (
    <Modal open={event !== null} onClose={onClose} title="Add seats" description={event ? `${event.name}: ${event.available_seats} of ${event.total_seats} seats currently available.` : undefined} size="sm">
      {event && <AddSeatsFormBody key={event.id} event={event} onClose={onClose} onUpdated={onUpdated} />}
    </Modal>
  );
}

function AddSeatsFormBody({ event, onClose, onUpdated }: { event: EventItem; onClose: () => void; onUpdated: (e: EventItem) => void }) {
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AddSeatsForm>({ resolver: zodResolver(addSeatsSchema), defaultValues: { seats: "" } });

  const submit = handleSubmit(async ({ seats }) => {
    setSubmitting(true);
    try {
      const updated = await eventService.addSeats(event.id, Number(seats));
      toast.success(`Added ${seats} seats. ${updated.available_seats} now available.`);
      onUpdated(updated);
      onClose();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Input label="Seats to add" inputMode="numeric" autoFocus error={errors.seats?.message} {...register("seats")} />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={submitting}>Cancel</Button>
        <Button type="submit" loading={submitting}>Add seats</Button>
      </div>
    </form>
  );
}

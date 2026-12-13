import { z } from "zod";

/** Form values stay strings (that is what inputs produce) and are converted on submit. */
export const eventFormSchema = z.object({
  event_code: z
    .string()
    .trim()
    .min(2, "Use at least 2 characters")
    .max(30, "Use at most 30 characters")
    .regex(/^[A-Za-z0-9_-]+$/, "Letters, numbers, dashes and underscores only"),
  name: z.string().trim().min(2, "Enter an event name").max(200),
  description: z.string().max(5000, "Keep the description under 5000 characters"),
  venue: z.string().trim().min(2, "Enter a venue").max(200),
  category: z.string().trim().min(2, "Choose or enter a category").max(50),
  event_date: z.string().min(1, "Choose a date and time"),
  ticket_price: z.string().trim().regex(/^\d+(\.\d{1,2})?$/, "Enter a price like 499 or 499.50"),
  total_seats: z.string().trim().regex(/^[1-9]\d*$/, "Enter a whole number of at least 1"),
  image_url: z
    .string()
    .trim()
    .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "Enter a full image URL starting with http(s)://"),
});
export type EventFormValues = z.infer<typeof eventFormSchema>;

export const addSeatsSchema = z.object({
  seats: z.string().trim().regex(/^[1-9]\d*$/, "Enter a whole number of at least 1"),
});
export type AddSeatsForm = z.infer<typeof addSeatsSchema>;

/** Ticket quantity rule: whole number, at least 1, no more than what is left. */
export function validateQuantity(value: number, available: number): string | null {
  if (!Number.isFinite(value) || !Number.isInteger(value)) return "Enter a whole number of tickets";
  if (value < 1) return "Choose at least 1 ticket";
  if (value > available) return available === 1 ? "Only 1 ticket is left" : `Only ${available} tickets are left`;
  return null;
}

import { AxiosError } from "axios";
import { describe, expect, it } from "vitest";

import { availabilityOf } from "../src/utils/eventState";
import { getErrorMessage } from "../src/utils/errors";
import { formatPrice, fromDateTimeLocal, toDateTimeLocal } from "../src/utils/format";

function httpError(status: number, data: unknown): AxiosError {
  return new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, undefined, { status, data } as never);
}

describe("formatPrice", () => {
  it("formats rupees and shows Free for zero", () => {
    expect(formatPrice("500.00")).toBe("₹500");
    expect(formatPrice("1499.5")).toBe("₹1,499.50");
    expect(formatPrice(0)).toBe("Free");
  });
});

describe("datetime-local conversion", () => {
  it("round-trips a UTC timestamp through the local input format", () => {
    const iso = "2027-03-10T13:30:00.000Z";
    expect(fromDateTimeLocal(toDateTimeLocal(iso))).toBe(iso);
  });
});

describe("getErrorMessage", () => {
  it("uses the API's detail string", () => {
    expect(getErrorMessage(httpError(409, { detail: "An event with code 'X' already exists" }))).toBe("An event with code 'X' already exists");
  });

  it("summarises validation errors with the field name", () => {
    const err = httpError(422, { detail: [{ loc: ["body", "tickets"], msg: "Input should be a valid integer" }] });
    expect(getErrorMessage(err)).toBe("tickets: Input should be a valid integer");
  });

  it("explains network failures", () => {
    expect(getErrorMessage(new AxiosError("Network Error"))).toMatch(/cannot reach the server/i);
  });

  it("falls back for unknown values", () => {
    expect(getErrorMessage({})).toMatch(/something went wrong/i);
  });
});

describe("availabilityOf", () => {
  const base = { available_seats: 50, has_started: false, is_sold_out: false };
  it("prioritises started, then sold out, then low stock", () => {
    expect(availabilityOf({ ...base, has_started: true, is_sold_out: true })).toBe("started");
    expect(availabilityOf({ ...base, available_seats: 0, is_sold_out: true })).toBe("sold_out");
    expect(availabilityOf({ ...base, available_seats: 5 })).toBe("low");
    expect(availabilityOf(base)).toBe("available");
  });
});

import { describe, expect, it } from "vitest";

import { loginSchema, registerSchema } from "../src/schemas/auth";
import { addSeatsSchema, eventFormSchema, validateQuantity } from "../src/schemas/event";

const validRegistration = { full_name: "Asha Rao", email: "asha@example.com", password: "Passw0rd1", confirm_password: "Passw0rd1" };

describe("registerSchema", () => {
  it("accepts a valid registration", () => {
    expect(registerSchema.safeParse(validRegistration).success).toBe(true);
  });

  it.each([
    ["too short", "Pw0rd"],
    ["no number", "OnlyLetters"],
    ["no letter", "12345678"],
  ])("rejects a password that is %s", (_label, password) => {
    expect(registerSchema.safeParse({ ...validRegistration, password, confirm_password: password }).success).toBe(false);
  });

  it("rejects mismatched password confirmation on the confirm field", () => {
    const result = registerSchema.safeParse({ ...validRegistration, confirm_password: "Different1" });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0].path).toEqual(["confirm_password"]);
  });

  it("rejects an invalid email", () => {
    expect(registerSchema.safeParse({ ...validRegistration, email: "nope" }).success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("requires email and password", () => {
    expect(loginSchema.safeParse({ email: "", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });
});

describe("validateQuantity", () => {
  it("accepts whole numbers from 1 up to the seats left", () => {
    expect(validateQuantity(1, 5)).toBeNull();
    expect(validateQuantity(5, 5)).toBeNull();
  });

  it.each([0, -2])("rejects %i as below the minimum", (n) => {
    expect(validateQuantity(n, 5)).toMatch(/at least 1/i);
  });

  it.each([1.5, Number.NaN, Number.POSITIVE_INFINITY])("rejects %s as not a whole number", (n) => {
    expect(validateQuantity(n, 5)).toMatch(/whole number/i);
  });

  it("rejects more than the seats left, with a clear message", () => {
    expect(validateQuantity(6, 5)).toBe("Only 5 tickets are left");
    expect(validateQuantity(2, 1)).toBe("Only 1 ticket is left");
  });
});

describe("eventFormSchema", () => {
  const valid = {
    event_code: "MUS-0042",
    name: "Sunset Sessions",
    description: "",
    venue: "Lakeside Arena",
    category: "concert",
    event_date: "2027-05-01T19:30",
    ticket_price: "499.50",
    total_seats: "120",
    image_url: "",
  };

  it("accepts a valid event, including an empty optional image URL", () => {
    expect(eventFormSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ["price with 3 decimals", { ticket_price: "10.999" }],
    ["negative price", { ticket_price: "-5" }],
    ["zero seats", { total_seats: "0" }],
    ["fractional seats", { total_seats: "2.5" }],
    ["event code with spaces", { event_code: "bad code" }],
    ["missing date", { event_date: "" }],
    ["image URL without scheme", { image_url: "example.com/a.jpg" }],
  ])("rejects %s", (_label, patch) => {
    expect(eventFormSchema.safeParse({ ...valid, ...patch }).success).toBe(false);
  });
});

describe("addSeatsSchema", () => {
  it("accepts positive whole numbers only", () => {
    expect(addSeatsSchema.safeParse({ seats: "50" }).success).toBe(true);
    expect(addSeatsSchema.safeParse({ seats: "0" }).success).toBe(false);
    expect(addSeatsSchema.safeParse({ seats: "1.5" }).success).toBe(false);
    expect(addSeatsSchema.safeParse({ seats: "" }).success).toBe(false);
  });
});

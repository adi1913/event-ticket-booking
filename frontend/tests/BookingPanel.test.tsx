import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError } from "axios";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BookingPanel } from "../src/components/events/BookingPanel";
import { useAuth } from "../src/context/AuthContext";
import { ToastProvider } from "../src/context/ToastContext";
import { eventService } from "../src/services/eventService";
import type { EventItem } from "../src/types";
import { makeBooking, makeEvent } from "./fixtures";

vi.mock("../src/context/AuthContext", () => ({ useAuth: vi.fn() }));
vi.mock("../src/services/eventService", () => ({ eventService: { book: vi.fn() } }));

const member = { id: 1, full_name: "Asha Rao", email: "asha@example.com", role: "user" as const, created_at: "2026-01-01T00:00:00Z" };

function setAuth(signedIn: boolean) {
  vi.mocked(useAuth).mockReturnValue({
    user: signedIn ? member : null,
    loading: false,
    isAdmin: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  });
}

function renderPanel(event: EventItem, onChanged = vi.fn()) {
  render(
    <MemoryRouter initialEntries={["/events/1"]}>
      <ToastProvider>
        <Routes>
          <Route path="/events/1" element={<BookingPanel event={event} onChanged={onChanged} />} />
          <Route path="/bookings" element={<p>Bookings page</p>} />
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>,
  );
  return { onChanged };
}

const qtyInput = () => screen.getByLabelText("Number of tickets");

describe("BookingPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setAuth(true);
  });

  it("shows the price and calculates the total from the quantity", async () => {
    const user = userEvent.setup();
    renderPanel(makeEvent({ available_seats: 10 }));
    expect(screen.getByText("₹500", { selector: "dd" })).toBeInTheDocument();
    await user.clear(qtyInput());
    await user.type(qtyInput(), "3");
    expect(screen.getByText("₹1,500", { selector: "dd" })).toBeInTheDocument();
  });

  it("blocks quantities above the seats left and disables booking", async () => {
    const user = userEvent.setup();
    renderPanel(makeEvent({ available_seats: 3 }));
    await user.clear(qtyInput());
    await user.type(qtyInput(), "5");
    expect(screen.getByRole("alert")).toHaveTextContent("Only 3 tickets are left");
    expect(screen.getByRole("button", { name: "Book tickets" })).toBeDisabled();
  });

  it.each([
    ["0", "Choose at least 1 ticket"],
    ["1.5", "Enter a whole number of tickets"],
    ["abc", "Enter a whole number of tickets"],
  ])("explains why %s is invalid", async (value, message) => {
    const user = userEvent.setup();
    renderPanel(makeEvent({ available_seats: 10 }));
    await user.clear(qtyInput());
    await user.type(qtyInput(), value);
    expect(screen.getByRole("alert")).toHaveTextContent(message);
    expect(screen.getByRole("button", { name: "Book tickets" })).toBeDisabled();
  });

  it("steppers stay within 1 and the seats left", async () => {
    const user = userEvent.setup();
    renderPanel(makeEvent({ available_seats: 2 }));
    await user.click(screen.getByRole("button", { name: "Decrease tickets" }));
    expect(qtyInput()).toHaveValue("1");
    await user.click(screen.getByRole("button", { name: "Increase tickets" }));
    await user.click(screen.getByRole("button", { name: "Increase tickets" }));
    expect(qtyInput()).toHaveValue("2");
  });

  it("offers no booking for a sold-out event", () => {
    renderPanel(makeEvent({ available_seats: 0, is_sold_out: true }));
    expect(screen.getByText("This event is sold out.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Book tickets" })).not.toBeInTheDocument();
  });

  it("offers no booking once the event has started", () => {
    renderPanel(makeEvent({ has_started: true }));
    expect(screen.getByText(/already started/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Book tickets" })).not.toBeInTheDocument();
  });

  it("sends signed-out visitors to log in instead of booking", async () => {
    setAuth(false);
    const user = userEvent.setup();
    renderPanel(makeEvent());
    await user.click(screen.getByRole("button", { name: "Log in to book" }));
    expect(await screen.findByText("Login page")).toBeInTheDocument();
    expect(eventService.book).not.toHaveBeenCalled();
  });

  it("books the chosen quantity and goes to My Bookings", async () => {
    vi.mocked(eventService.book).mockResolvedValue(makeBooking({ tickets: 2 }));
    const user = userEvent.setup();
    renderPanel(makeEvent({ id: 1, available_seats: 10 }));
    await user.clear(qtyInput());
    await user.type(qtyInput(), "2");
    await user.click(screen.getByRole("button", { name: "Book tickets" }));
    expect(await screen.findByText("Bookings page")).toBeInTheDocument();
    expect(eventService.book).toHaveBeenCalledWith(1, 2);
  });

  it("shows the server's reason when booking fails and refreshes the event", async () => {
    vi.mocked(eventService.book).mockRejectedValue(
      new AxiosError("Conflict", "ERR_BAD_REQUEST", undefined, undefined, { status: 409, data: { detail: "Only 1 seat(s) left; you requested 2" } } as never),
    );
    const user = userEvent.setup();
    const { onChanged } = renderPanel(makeEvent({ available_seats: 10 }));
    await user.clear(qtyInput());
    await user.type(qtyInput(), "2");
    await user.click(screen.getByRole("button", { name: "Book tickets" }));
    expect((await screen.findAllByText("Only 1 seat(s) left; you requested 2")).length).toBeGreaterThan(0);
    expect(onChanged).toHaveBeenCalled();
    expect(screen.queryByText("Bookings page")).not.toBeInTheDocument();
  });
});

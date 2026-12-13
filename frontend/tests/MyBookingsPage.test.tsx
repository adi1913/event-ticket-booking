import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ToastProvider } from "../src/context/ToastContext";
import { MyBookingsPage } from "../src/pages/MyBookingsPage";
import { bookingService } from "../src/services/bookingService";
import { makeBooking } from "./fixtures";

vi.mock("../src/services/bookingService", () => ({ bookingService: { mine: vi.fn(), cancel: vi.fn() } }));

const past = new Date(Date.now() - 3 * 86_400_000).toISOString();

function renderPage() {
  render(
    <MemoryRouter>
      <ToastProvider>
        <MyBookingsPage />
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe("MyBookingsPage", () => {
  beforeEach(() => vi.clearAllMocks());

  it("sorts bookings into upcoming, past and cancelled tabs", async () => {
    vi.mocked(bookingService.mine).mockResolvedValue([
      makeBooking({ id: 1, booking_reference: "BK-UP" }),
      makeBooking({ id: 2, booking_reference: "BK-PAST", can_cancel: false, event: { ...makeBooking().event, event_date: past } }),
      makeBooking({ id: 3, booking_reference: "BK-CANC", booking_status: "cancelled", can_cancel: false, cancelled_at: past }),
    ]);
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByText("BK-UP")).toBeInTheDocument();
    expect(screen.queryByText("BK-PAST")).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Past/ }));
    expect(screen.getByText("BK-PAST")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Cancel booking/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Cancelled/ }));
    expect(screen.getByText("BK-CANC")).toBeInTheDocument();
  });

  it("asks for confirmation before cancelling, and keeps the booking if declined", async () => {
    vi.mocked(bookingService.mine).mockResolvedValue([makeBooking()]);
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Cancel booking BK-ABC12345" }));
    const dialog = screen.getByRole("dialog", { name: "Cancel this booking?" });
    await user.click(within(dialog).getByRole("button", { name: "Keep it" }));

    expect(bookingService.cancel).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel booking BK-ABC12345" })).toBeInTheDocument();
  });

  it("cancels after confirmation and moves the booking to the Cancelled tab", async () => {
    vi.mocked(bookingService.mine).mockResolvedValue([makeBooking()]);
    vi.mocked(bookingService.cancel).mockResolvedValue(makeBooking({ booking_status: "cancelled", can_cancel: false, cancelled_at: new Date().toISOString() }));
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Cancel booking BK-ABC12345" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Yes, cancel booking" }));

    expect(bookingService.cancel).toHaveBeenCalledWith(11);
    expect(await screen.findByText(/No upcoming bookings|You have no upcoming bookings/)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Cancelled/ })).toHaveTextContent("1");
  });

  it("shows an empty state with a call to action when there are no bookings", async () => {
    vi.mocked(bookingService.mine).mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText("You have no upcoming bookings.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Find an event" })).toHaveAttribute("href", "/events");
  });

  it("shows an error with a retry button when loading fails", async () => {
    vi.mocked(bookingService.mine).mockRejectedValueOnce(new Error("boom")).mockResolvedValueOnce([]);
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByRole("alert")).toHaveTextContent("boom");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("You have no upcoming bookings.")).toBeInTheDocument();
  });
});

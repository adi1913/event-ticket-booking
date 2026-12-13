import { LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { PageHeader } from "../components/common/PageHeader";
import { Badge } from "../components/ui/Badge";
import { Button, ButtonLink } from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useFetch } from "../hooks/useFetch";
import { bookingService } from "../services/bookingService";
import { formatDate } from "../utils/format";

export function ProfilePage() {
  useDocumentTitle("Profile");
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { data: bookings } = useFetch(() => bookingService.mine(), []);
  if (!user) return null; // ProtectedRoute guarantees a user; this satisfies the type checker.

  const confirmed = (bookings ?? []).filter((b) => b.booking_status === "confirmed");
  const upcoming = confirmed.filter((b) => b.can_cancel).length;
  const tickets = confirmed.reduce((sum, b) => sum + b.tickets, 0);

  const rows = [
    { label: "Full name", value: user.full_name },
    { label: "Email", value: user.email },
    { label: "Member since", value: formatDate(user.created_at) },
  ];

  return (
    <div className="page-container max-w-3xl space-y-8 py-10 sm:py-14">
      <PageHeader title="Your profile" />
      <section aria-label="Account details" className="rounded-lg border border-line bg-white p-5 shadow-card sm:p-6">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ink text-xl font-extrabold text-paper" aria-hidden="true">{user.full_name.charAt(0).toUpperCase()}</span>
          <div className="min-w-0">
            <p className="truncate text-lg font-extrabold">{user.full_name}</p>
            <Badge tone={user.role === "admin" ? "accent" : "neutral"}>{user.role === "admin" ? "Administrator" : "Member"}</Badge>
          </div>
        </div>
        <dl className="mt-6 divide-y divide-line">
          {rows.map((r) => (
            <div key={r.label} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between">
              <dt className="text-sm font-semibold text-ink-muted">{r.label}</dt>
              <dd className="min-w-0 break-words font-semibold">{r.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-xs text-ink-muted">Account details are read-only for now.</p>
      </section>

      <section aria-label="Booking summary" className="grid grid-cols-2 gap-4">
        <div className="rounded-lg border border-line bg-white p-5 shadow-card"><p className="text-sm font-semibold text-ink-muted">Upcoming bookings</p><p className="mt-2 text-3xl font-extrabold">{upcoming}</p></div>
        <div className="rounded-lg border border-line bg-white p-5 shadow-card"><p className="text-sm font-semibold text-ink-muted">Tickets booked</p><p className="mt-2 text-3xl font-extrabold">{tickets}</p></div>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row">
        <ButtonLink to="/bookings">View my bookings</ButtonLink>
        <Button variant="secondary" onClick={() => { logout(); toast.info("You have been signed out."); navigate("/"); }}>
          <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
        </Button>
      </div>
    </div>
  );
}

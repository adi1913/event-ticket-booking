import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ShieldAlert } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { ButtonLink } from "../ui/Button";
import { EmptyState, Skeleton } from "../ui/Feedback";

function GuardSkeleton() {
  return (
    <div className="page-container space-y-4 py-12" aria-busy="true">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

/** Requires a signed-in user; sends visitors to /login and brings them back afterwards. */
export function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <GuardSkeleton />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}

/** Requires an admin. The backend enforces this too; this only avoids showing a broken UI. */
export function AdminRoute() {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();
  if (loading) return <GuardSkeleton />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (!isAdmin) {
    return (
      <div className="page-container py-16">
        <EmptyState
          icon={ShieldAlert}
          title="Admins only"
          description="Your account doesn't have access to this area."
          action={<ButtonLink to="/events">Browse events</ButtonLink>}
        />
      </div>
    );
  }
  return <Outlet />;
}

import { NavLink, Outlet } from "react-router-dom";

import { cn } from "../../utils/cn";

const tab = ({ isActive }: { isActive: boolean }) =>
  cn("flex h-11 items-center border-b-2 px-1 text-sm font-bold", isActive ? "border-accent text-ink" : "border-transparent text-ink-muted hover:text-ink");

export function AdminLayout() {
  return (
    <div>
      <div className="border-b border-line bg-sand/50">
        <div className="page-container pt-6">
          <p className="eyebrow">Admin console</p>
          <nav aria-label="Admin" className="mt-3 flex gap-6">
            <NavLink to="/admin" end className={tab}>Overview</NavLink>
            <NavLink to="/admin/events" className={tab}>Events</NavLink>
          </nav>
        </div>
      </div>
      <div className="page-container py-8 sm:py-10">
        <Outlet />
      </div>
    </div>
  );
}

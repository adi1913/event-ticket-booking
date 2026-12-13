import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { CalendarCheck, LayoutDashboard, LogOut, Menu, User as UserIcon } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { cn } from "../../utils/cn";
import { Button, ButtonLink } from "../ui/Button";
import { Dropdown, DropdownButton, DropdownLink } from "../ui/Dropdown";
import { Logo } from "./Logo";
import { MobileDrawer } from "./MobileDrawer";

const desktopLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    "relative flex h-16 items-center px-1 text-sm font-semibold transition-colors",
    isActive ? "text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-accent" : "text-ink-muted hover:text-ink",
  );

const drawerLink = ({ isActive }: { isActive: boolean }) =>
  cn("flex min-h-12 items-center rounded-md px-3 text-lg font-bold", isActive ? "bg-sand text-ink" : "text-ink-soft hover:bg-sand");

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => setDrawerOpen(false), [pathname]);

  const handleLogout = () => {
    logout();
    toast.info("You have been signed out.");
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur-sm">
      <div className="page-container flex h-16 items-center justify-between gap-6">
        <div className="flex items-center gap-10">
          <Logo />
          <nav aria-label="Primary" className="hidden items-center gap-6 md:flex">
            <NavLink to="/events" className={desktopLink}>
              Explore Events
            </NavLink>
            {user && (
              <NavLink to="/bookings" className={desktopLink}>
                My Bookings
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={desktopLink}>
                Admin
              </NavLink>
            )}
          </nav>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <Dropdown
              label="Account menu"
              trigger={
                <>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-sm font-bold text-paper" aria-hidden="true">
                    {user.full_name.charAt(0).toUpperCase()}
                  </span>
                  <span className="max-w-[9rem] truncate text-sm font-semibold">{user.full_name}</span>
                </>
              }
            >
              <div className="border-b border-line px-4 py-3">
                <p className="truncate text-sm font-bold">{user.full_name}</p>
                <p className="truncate text-xs text-ink-muted">{user.email}</p>
              </div>
              <DropdownLink to="/profile" icon={<UserIcon className="h-4 w-4" aria-hidden="true" />}>
                Profile
              </DropdownLink>
              <DropdownLink to="/bookings" icon={<CalendarCheck className="h-4 w-4" aria-hidden="true" />}>
                My Bookings
              </DropdownLink>
              {isAdmin && (
                <DropdownLink to="/admin" icon={<LayoutDashboard className="h-4 w-4" aria-hidden="true" />}>
                  Admin dashboard
                </DropdownLink>
              )}
              <DropdownButton onClick={handleLogout} icon={<LogOut className="h-4 w-4" aria-hidden="true" />}>
                Sign out
              </DropdownButton>
            </Dropdown>
          ) : (
            <>
              <ButtonLink to="/login" variant="ghost">
                Log in
              </ButtonLink>
              <ButtonLink to="/register">Create account</ButtonLink>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open menu"
          aria-expanded={drawerOpen}
          className="flex h-11 w-11 items-center justify-center rounded-md hover:bg-ink/5 md:hidden"
        >
          <Menu className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>

      <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <nav aria-label="Mobile" className="flex flex-col gap-1">
          <NavLink to="/events" className={drawerLink}>
            Explore Events
          </NavLink>
          {user && (
            <>
              <NavLink to="/bookings" className={drawerLink}>
                My Bookings
              </NavLink>
              <NavLink to="/profile" className={drawerLink}>
                Profile
              </NavLink>
            </>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={drawerLink}>
              Admin dashboard
            </NavLink>
          )}
        </nav>
        <div className="mt-8 border-t border-line pt-6">
          {user ? (
            <div className="space-y-4">
              <p className="text-sm text-ink-muted">
                Signed in as <span className="font-semibold text-ink">{user.email}</span>
              </p>
              <Button variant="secondary" fullWidth onClick={handleLogout}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <ButtonLink to="/register" size="lg" fullWidth>
                Create account
              </ButtonLink>
              <ButtonLink to="/login" variant="secondary" size="lg" fullWidth>
                Log in
              </ButtonLink>
            </div>
          )}
        </div>
      </MobileDrawer>
    </header>
  );
}

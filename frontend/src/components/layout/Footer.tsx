import { Link } from "react-router-dom";

import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line bg-sand/60">
      <div className="page-container grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <Logo />
          <p className="mt-4 max-w-sm text-sm text-ink-muted">
            Live music, theatre, sport and conferences. Find something worth leaving the house for and book it in a few taps.
          </p>
        </div>
        <nav aria-label="Discover">
          <h2 className="eyebrow">Discover</h2>
          <ul className="mt-4 space-y-3 text-sm font-medium">
            <li>
              <Link to="/events" className="hover:text-accent-strong">All events</Link>
            </li>
            <li>
              <Link to="/events?category=concert" className="hover:text-accent-strong">Concerts</Link>
            </li>
            <li>
              <Link to="/events?category=conference" className="hover:text-accent-strong">Conferences</Link>
            </li>
            <li>
              <Link to="/events?category=sports" className="hover:text-accent-strong">Sports</Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Account">
          <h2 className="eyebrow">Account</h2>
          <ul className="mt-4 space-y-3 text-sm font-medium">
            <li>
              <Link to="/bookings" className="hover:text-accent-strong">My bookings</Link>
            </li>
            <li>
              <Link to="/login" className="hover:text-accent-strong">Log in</Link>
            </li>
            <li>
              <Link to="/register" className="hover:text-accent-strong">Create account</Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-line">
        <p className="page-container py-5 text-xs text-ink-muted">© {new Date().getFullYear()} Encore. Built as a demonstration ticketing product.</p>
      </div>
    </footer>
  );
}

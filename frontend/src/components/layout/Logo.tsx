import { Link } from "react-router-dom";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link to="/" aria-label="Encore home" className={`inline-flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true">
        <rect width="32" height="32" rx="6" fill="#16130F" />
        <path d="M8 11h16v3.2a2.8 2.8 0 0 0 0 5.6V23H8v-3.2a2.8 2.8 0 0 0 0-5.6z" fill="#D6401F" />
      </svg>
      <span className="text-xl font-extrabold tracking-tight">encore</span>
    </Link>
  );
}

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

import { cn } from "../../utils/cn";

interface DropdownProps {
  /** Content of the button that opens the menu. */
  trigger: ReactNode;
  label: string;
  children: ReactNode;
  align?: "left" | "right";
}

export function Dropdown({ trigger, label, children, align = "right" }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 items-center gap-2 rounded-md px-2 hover:bg-ink/5"
      >
        {trigger}
      </button>
      {open && (
        <div
          role="menu"
          onClick={() => setOpen(false)}
          className={cn(
            "absolute z-40 mt-2 w-60 animate-fade-in overflow-hidden rounded-lg border border-line bg-white py-1 shadow-pop",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          {children}
        </div>
      )}
    </div>
  );
}

const ITEM = "flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left text-sm font-medium text-ink hover:bg-sand";

export function DropdownLink({ to, icon, children }: { to: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <Link role="menuitem" to={to} className={ITEM}>
      {icon}
      {children}
    </Link>
  );
}

export function DropdownButton({ onClick, icon, children }: { onClick: () => void; icon?: ReactNode; children: ReactNode }) {
  return (
    <button role="menuitem" type="button" onClick={onClick} className={ITEM}>
      {icon}
      {children}
    </button>
  );
}

import type { ReactNode } from "react";
import { CalendarCheck, Ticket, Undo2 } from "lucide-react";

const POINTS = [
  { icon: Ticket, title: "Book in seconds", text: "Pick your seats count and you're done. No forms, no queue." },
  { icon: Undo2, title: "Cancel before the show", text: "Plans change. Cancel any time before the event starts and your seats are released." },
  { icon: CalendarCheck, title: "Everything in one place", text: "Upcoming, past and cancelled bookings, each with its reference." },
];

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-[calc(100dvh-4rem)] lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-ink p-12 text-paper lg:flex">
        <p className="text-eyebrow uppercase tracking-widest text-paper/60">Encore</p>
        <div>
          <p className="max-w-md text-headline">Good nights start with a good ticket.</p>
          <ul className="mt-10 space-y-6">
            {POINTS.map(({ icon: Icon, title: t, text }) => (
              <li key={t} className="flex gap-4">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                <div>
                  <p className="font-bold">{t}</p>
                  <p className="text-sm text-paper/70">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <span />
      </aside>
      <section className="flex items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">
          <h1 className="text-headline">{title}</h1>
          <p className="mt-2 text-ink-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </section>
    </div>
  );
}

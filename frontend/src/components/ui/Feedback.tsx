import type { ReactNode } from "react";
import { AlertTriangle, Loader2, type LucideIcon } from "lucide-react";

import { cn } from "../../utils/cn";
import { Button } from "./Button";

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("h-5 w-5 animate-spin text-ink-muted", className)} aria-label="Loading" role="status" />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("animate-pulse rounded-md bg-sand", className)} />;
}

interface StateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  tone?: "neutral" | "danger";
  className?: string;
}

function StateBlock({ icon: Icon, title, description, action, tone = "neutral", className }: StateProps) {
  return (
    <div className={cn("flex flex-col items-center rounded-lg border border-dashed border-line-strong px-6 py-12 text-center", className)}>
      <div className={cn("flex h-12 w-12 items-center justify-center rounded-full", tone === "danger" ? "bg-danger-soft text-danger" : "bg-sand text-ink-soft")}>
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-title">{title}</h2>
      {description && <p className="mt-1 max-w-md text-sm text-ink-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function EmptyState(props: Omit<StateProps, "tone">) {
  return <StateBlock {...props} />;
}

export function ErrorState({
  title = "We couldn't load this",
  message,
  onRetry,
  className,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div role="alert">
      <StateBlock
        icon={AlertTriangle}
        tone="danger"
        title={title}
        description={message}
        className={className}
        action={onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
      />
    </div>
  );
}

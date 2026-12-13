import { useState } from "react";

import { categoryMeta } from "../../utils/categories";
import { cn } from "../../utils/cn";

interface EventCoverProps {
  name: string;
  category: string;
  imageUrl: string | null;
  /** Describe the image only where it is the sole carrier of meaning; cards use the visible title instead. */
  alt?: string;
  compact?: boolean;
}

/** Event photo, or a tonal typographic cover when there is no photo (or it fails to load). */
export function EventCover({ name, category, imageUrl, alt = "", compact = false }: EventCoverProps) {
  const [failed, setFailed] = useState(false);
  if (imageUrl && !failed) {
    return <img src={imageUrl} alt={alt} loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover" />;
  }
  const { icon: Icon, tone } = categoryMeta(category);
  return (
    <div className={cn("flex h-full w-full flex-col justify-between", tone, compact ? "p-2" : "p-4 sm:p-5")} role={alt ? "img" : undefined} aria-label={alt || undefined}>
      <Icon className={compact ? "h-5 w-5 opacity-70" : "h-7 w-7 opacity-70"} aria-hidden="true" />
      {!compact && <span className="line-clamp-3 text-xl font-extrabold leading-tight tracking-tight">{name}</span>}
    </div>
  );
}

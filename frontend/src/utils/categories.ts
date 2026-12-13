import { Drama, Mic, Music, Presentation, Sparkles, Ticket, Trophy, type LucideIcon } from "lucide-react";

export const CATEGORIES = ["concert", "conference", "sports", "theatre", "comedy", "festival"] as const;

interface CategoryMeta {
  icon: LucideIcon;
  /** Muted tonal background used for events without a photo. */
  tone: string;
}

const META: Record<string, CategoryMeta> = {
  concert: { icon: Music, tone: "bg-[#F1DCD3] text-[#5A2616]" },
  conference: { icon: Presentation, tone: "bg-[#DCE4E0] text-[#1E3A30]" },
  sports: { icon: Trophy, tone: "bg-[#EADFC4] text-[#5A4310]" },
  theatre: { icon: Drama, tone: "bg-[#E2D9E6] text-[#40294F]" },
  comedy: { icon: Mic, tone: "bg-[#F3E3BD] text-[#5C4207]" },
  festival: { icon: Sparkles, tone: "bg-[#D9E3EC] text-[#1F3A52]" },
};

const FALLBACK: CategoryMeta = { icon: Ticket, tone: "bg-sand text-ink-soft" };

export function categoryMeta(category: string): CategoryMeta {
  return META[category.toLowerCase()] ?? FALLBACK;
}

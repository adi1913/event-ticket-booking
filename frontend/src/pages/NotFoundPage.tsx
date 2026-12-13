import { Compass } from "lucide-react";

import { ButtonLink } from "../components/ui/Button";
import { EmptyState } from "../components/ui/Feedback";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export function NotFoundPage() {
  useDocumentTitle("Page not found");
  return (
    <div className="page-container py-20">
      <EmptyState
        icon={Compass}
        title="This page doesn't exist"
        description="The link may be broken, or the page may have been moved."
        action={<ButtonLink to="/events">Browse events</ButtonLink>}
      />
    </div>
  );
}

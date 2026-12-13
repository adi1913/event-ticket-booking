import { forwardRef, useId, type TextareaHTMLAttributes } from "react";

import { cn } from "../../utils/cn";
import { Field, controlStyles, describedBy } from "./Field";

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  hint?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, hint, className, id, rows = 4, ...rest },
  ref,
) {
  const autoId = useId();
  const areaId = id ?? autoId;
  return (
    <Field id={areaId} label={label} error={error} hint={hint}>
      <textarea
        ref={ref}
        id={areaId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(areaId, error, hint)}
        className={cn(controlStyles, "py-2.5", error && "border-danger", className)}
        {...rest}
      />
    </Field>
  );
});

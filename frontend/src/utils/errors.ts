import { isAxiosError } from "axios";

interface ValidationIssue {
  loc?: Array<string | number>;
  msg?: string;
}

/** Turns any thrown value into a message that is safe and useful to show the user. */
export function getErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (isAxiosError(error)) {
    if (!error.response) return "Cannot reach the server. Check your connection and try again.";
    const detail: unknown = error.response.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && detail.length > 0) {
      const issue = detail[0] as ValidationIssue;
      const field = issue.loc?.filter((p) => p !== "body" && p !== "query").join(".");
      const msg = (issue.msg ?? "Invalid value").replace(/^Value error, /, "");
      return field ? `${field}: ${msg}` : msg;
    }
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

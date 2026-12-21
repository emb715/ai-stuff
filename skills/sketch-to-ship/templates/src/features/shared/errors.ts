import { ApiError } from "../../contract";
import type { StateKind } from "../../design-system";

/** Maps an API failure to the design system state that shows it. */
export function stateForError(error: unknown): StateKind {
  if (!(error instanceof ApiError)) return "error";
  switch (error.kind) {
    case "unauthenticated":
      return "signed-out";
    case "forbidden":
      return "forbidden";
    case "not-found":
      return "not-found";
    case "unreachable":
      return "offline";
    default:
      return "error";
  }
}

export function fieldErrorsOf(error: unknown): Record<string, string[]> {
  return error instanceof ApiError && error.kind === "invalid" ? error.fieldErrors : {};
}

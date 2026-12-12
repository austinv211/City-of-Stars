/**
 * A readable message from anything thrown. Supabase returns plain
 * `{ message }` objects, not Error instances, so check for both.
 */
export function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (
    typeof err === "object" &&
    err !== null &&
    "message" in err &&
    typeof err.message === "string"
  )
    return err.message;
  return "Unknown error";
}

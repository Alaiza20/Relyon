// The database gives us dates as Date objects (for example created_at).
// Our shared types (lib/types/*) promise the frontend that dates are
// TEXT, like "2026-10-04T10:39:41.185Z".
//
// This helper makes that promise true: it copies a database row and
// turns every Date inside it into text. Everything else is left as is.
//
// Used in the action files, where results are sent to the frontend.

// Describes the result: every Date becomes a string, and a
// "Date or null" becomes "string or null".
type Serialized<T> = {
  [K in keyof T]: T[K] extends Date
    ? string
    : T[K] extends Date | null
      ? string | null
      : T[K];
};

export function serializeDates<T extends object>(row: T): Serialized<T> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    result[key] = value instanceof Date ? value.toISOString() : value;
  }
  return result as Serialized<T>;
}
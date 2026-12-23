/**
 * The entries of a record that is looked up by words of an author. An ordinary object also answers
 * to names such as `constructor`, which it has from its prototype.
 */
export const dictionary = <Value>(entries: Record<string, Value>): Record<string, Value> =>
  Object.assign(Object.create(null) as Record<string, Value>, entries);

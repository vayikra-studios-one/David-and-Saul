/**
 * In the app, Admin → Content could change content. In this game the content is in the repository
 * itself (src/content), so these leave it as it is.
 */
export function applyCollection<T>(_name: string, items: T[], _id?: (item: T) => string): T[] {
  return items;
}

export function itemOverride<T>(_collection: string, _id: string): { patch?: Partial<T>; added?: boolean } | null {
  return null;
}

import type { SavedBookmark } from '../types/domain';

export const BOOKMARK_STORAGE_KEY = 'yod_saved_opportunities_v1';

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function getDefaultStorage(): StorageAdapter | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  return window.localStorage;
}

export function readBookmarks(storage: StorageAdapter | null = getDefaultStorage()): SavedBookmark[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(BOOKMARK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedBookmark =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.slug === 'string' &&
        typeof item.title === 'string'
    );
  } catch {
    return [];
  }
}

export function isBookmarked(
  id: string,
  storage: StorageAdapter | null = getDefaultStorage()
): boolean {
  return readBookmarks(storage).some((b) => b.id === id);
}

export function saveBookmark(
  bookmark: Omit<SavedBookmark, 'saved_at'> & { saved_at?: string },
  storage: StorageAdapter | null = getDefaultStorage()
): SavedBookmark[] {
  const existing = readBookmarks(storage);
  if (existing.some((item) => item.id === bookmark.id)) {
    return existing;
  }
  const next: SavedBookmark[] = [
    {
      id: bookmark.id,
      slug: bookmark.slug,
      title: bookmark.title,
      organization_name: bookmark.organization_name,
      application_deadline: bookmark.application_deadline,
      saved_at: bookmark.saved_at ?? new Date().toISOString(),
    },
    ...existing,
  ];
  if (storage) {
    storage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(next));
  }
  return next;
}

export function removeBookmark(
  id: string,
  storage: StorageAdapter | null = getDefaultStorage()
): SavedBookmark[] {
  const existing = readBookmarks(storage);
  const next = existing.filter((item) => item.id !== id);
  if (storage) {
    storage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(next));
  }
  return next;
}

import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Opportunity, SavedBookmark } from '../types/domain';
import {
  BOOKMARK_STORAGE_KEY,
  readBookmarks,
  removeBookmark,
  saveBookmark,
} from '../utils/bookmarkStorage';

interface BookmarkContextValue {
  bookmarks: SavedBookmark[];
  isSaved: (id: string) => boolean;
  toggleSave: (opp: Pick<Opportunity, 'id' | 'slug' | 'title' | 'organization_name' | 'application_deadline'>) => boolean;
  removeSaved: (id: string) => void;
}

const BookmarkContext = createContext<BookmarkContextValue | undefined>(undefined);

export function BookmarkProvider({ children }: { children: React.ReactNode }) {
  const [bookmarks, setBookmarks] = useState<SavedBookmark[]>(() => readBookmarks());

  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key === BOOKMARK_STORAGE_KEY) {
        setBookmarks(readBookmarks());
      }
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  function isSaved(id: string): boolean {
    return bookmarks.some((item) => item.id === id);
  }

  function toggleSave(
    opp: Pick<Opportunity, 'id' | 'slug' | 'title' | 'organization_name' | 'application_deadline'>
  ): boolean {
    if (isSaved(opp.id)) {
      setBookmarks(removeBookmark(opp.id));
      return false;
    }
    setBookmarks(
      saveBookmark({
        id: opp.id,
        slug: opp.slug,
        title: opp.title,
        organization_name: opp.organization_name,
        application_deadline: opp.application_deadline,
      })
    );
    return true;
  }

  function removeSaved(id: string) {
    setBookmarks(removeBookmark(id));
  }

  return (
    <BookmarkContext.Provider value={{ bookmarks, isSaved, toggleSave, removeSaved }}>
      {children}
    </BookmarkContext.Provider>
  );
}

export function useBookmarks() {
  const ctx = useContext(BookmarkContext);
  if (!ctx) throw new Error('useBookmarks must be used inside BookmarkProvider');
  return ctx;
}

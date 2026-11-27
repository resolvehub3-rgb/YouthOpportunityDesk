import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isBookmarked,
  readBookmarks,
  removeBookmark,
  saveBookmark,
  type StorageAdapter,
} from './bookmarkStorage';

function createMemoryStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

test('bookmarkStorage saves, prevents duplicates, checks, and removes bookmarks', () => {
  const storage = createMemoryStorage();
  assert.deepEqual(readBookmarks(storage), []);

  saveBookmark(
    {
      id: 'opp-1',
      slug: 'tech-fellowship',
      title: 'Tech Fellowship',
      organization_name: 'Civic Labs',
      application_deadline: '2026-12-31T00:00:00.000Z',
    },
    storage
  );

  // Duplicate ID should not create a second entry
  saveBookmark(
    {
      id: 'opp-1',
      slug: 'tech-fellowship',
      title: 'Tech Fellowship',
      organization_name: 'Civic Labs',
      application_deadline: '2026-12-31T00:00:00.000Z',
    },
    storage
  );

  assert.equal(readBookmarks(storage).length, 1);
  assert.equal(isBookmarked('opp-1', storage), true);

  removeBookmark('opp-1', storage);
  assert.equal(readBookmarks(storage).length, 0);
  assert.equal(isBookmarked('opp-1', storage), false);
});

import { Q, type Database } from '@nozbe/watermelondb';
import Bookmark from '../infra/models/Bookmark';
import Note from '../infra/models/Note';

export type NewNote = {
  title: string;
  content: string;
  category: string;
};

export type NewBookmark = {
  title: string;
  url: string;
  category: string;
};

export type SearchScope = 'All' | 'Notes' | 'Bookmarks';

export type ContentSearchResult = {
  id: string;
  type: 'note' | 'bookmark';
  title: string;
  description: string;
  updatedAt: Date;
};

export const observeNotes = (database: Database) =>
  database.get<Note>('notes').query(Q.sortBy('updated_at', Q.desc)).observe();

export const observeBookmarks = (database: Database) =>
  database.get<Bookmark>('bookmarks').query(Q.sortBy('updated_at', Q.desc)).observe();

export const observeNote = (database: Database, id: string) =>
  database.get<Note>('notes').findAndObserve(id);

export const observeBookmark = (database: Database, id: string) =>
  database.get<Bookmark>('bookmarks').findAndObserve(id);

export function searchContent(
  notes: Note[],
  bookmarks: Bookmark[],
  query: string,
  scope: SearchScope,
): ContentSearchResult[] {
  const term = query.trim().toLowerCase();
  if (!term) return [];

  const noteResults = scope === 'Bookmarks'
    ? []
    : notes
      .filter((note) => `${note.title} ${note.content} ${note.category}`.toLowerCase().includes(term))
      .map((note) => ({
        id: note.id,
        type: 'note' as const,
        title: note.title,
        description: note.content || note.category,
        updatedAt: note.updatedAt,
      }));

  const bookmarkResults = scope === 'Notes'
    ? []
    : bookmarks
      .filter((bookmark) => `${bookmark.title} ${bookmark.url} ${bookmark.category}`.toLowerCase().includes(term))
      .map((bookmark) => ({
        id: bookmark.id,
        type: 'bookmark' as const,
        title: bookmark.title,
        description: bookmark.url,
        updatedAt: bookmark.updatedAt,
      }));

  return [...noteResults, ...bookmarkResults]
    .sort((first, second) => second.updatedAt.getTime() - first.updatedAt.getTime());
}

export async function createNote(database: Database, values: NewNote) {
  if (!values.title.trim()) {
    throw new Error('A note title is required.');
  }

  return database.write(() =>
    database.get<Note>('notes').create((note) => {
      note.title = values.title.trim();
      note.content = values.content;
      note.category = values.category.trim() || 'Personal';
      note.isPinned = false;
    }),
  );
}

export async function updateNote(
  database: Database,
  note: Note,
  values: Pick<NewNote, 'title' | 'content' | 'category'>,
) {
  if (!values.title.trim()) {
    throw new Error('A note title is required.');
  }

  await database.write(() =>
    note.update((record) => {
      record.title = values.title.trim();
      record.content = values.content;
      record.category = values.category.trim() || 'Personal';
    }),
  );
}

export async function toggleNotePin(database: Database, note: Note) {
  await database.write(() =>
    note.update((record) => {
      record.isPinned = !record.isPinned;
    }),
  );
}

export async function deleteNote(database: Database, note: Note) {
  await database.write(() => note.markAsDeleted());
}

export async function createBookmark(database: Database, values: NewBookmark) {
  if (!values.title.trim()) {
    throw new Error('A bookmark title is required.');
  }

  if (!/^https?:\/\/\S+$/i.test(values.url.trim())) {
    throw new Error('Enter a valid http or https URL.');
  }

  return database.write(() =>
    database.get<Bookmark>('bookmarks').create((bookmark) => {
      bookmark.title = values.title.trim();
      bookmark.url = values.url.trim();
      bookmark.category = values.category.trim() || 'Read Later';
    }),
  );
}

export async function deleteBookmark(database: Database, bookmark: Bookmark) {
  await database.write(() => bookmark.markAsDeleted());
}

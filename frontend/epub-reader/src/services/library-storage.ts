import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';

import type { LibraryBook, StoreBookInput } from '@/types/library';

const LIBRARY_KEY = 'epub-reader:library:v1';
const libraryDirectory = new Directory(Paths.document, 'epub-library');

function ensureLibraryDirectory() {
  if (!libraryDirectory.exists) libraryDirectory.create({ intermediates: true });
}

function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function loadLibrary(): Promise<LibraryBook[]> {
  const stored = await AsyncStorage.getItem(LIBRARY_KEY);
  if (!stored) return [];

  try {
    const books = JSON.parse(stored) as LibraryBook[];
    return books.filter((book) => new File(book.fileUri).exists);
  } catch {
    return [];
  }
}

export async function loadBook(id: string) {
  const books = await loadLibrary();
  return books.find((book) => book.id === id);
}

export async function storeBook({ asset, bytes, metadata }: StoreBookInput): Promise<LibraryBook> {
  ensureLibraryDirectory();
  const id = newId();
  const destination = new File(libraryDirectory, `${id}.epub`);
  destination.create();
  await destination.write(bytes);

  let coverUri: string | undefined;
  if (metadata.cover) {
    const coverFile = new File(libraryDirectory, `${id}.${metadata.cover.extension}`);
    coverFile.create({ overwrite: true });
    await coverFile.write(metadata.cover.bytes);
    coverUri = coverFile.uri;
  }

  return {
    id,
    title: metadata.title,
    author: metadata.author,
    coverUri,
    fileUri: destination.uri,
    fileName: asset.name,
    size: asset.size,
    importedAt: new Date().toISOString(),
  };
}

export function saveLibrary(books: LibraryBook[]) {
  return AsyncStorage.setItem(LIBRARY_KEY, JSON.stringify(books));
}

export async function deleteStoredBook(book: LibraryBook) {
  const epubFile = new File(book.fileUri);
  if (epubFile.exists) epubFile.delete();
  if (book.coverUri) {
    const coverFile = new File(book.coverUri);
    if (coverFile.exists) coverFile.delete();
  }
}

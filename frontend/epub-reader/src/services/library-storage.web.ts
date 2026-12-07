import type { LibraryBook, StoreBookInput } from '@/types/library';

type WebBookRecord = {
  book: LibraryBook;
  epub: Blob;
  cover?: Blob;
};

const DATABASE_NAME = 'epub-reader';
const STORE_NAME = 'books';

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME, { keyPath: 'book.id' });
      }
    };
  });
}

function requestResult<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

function transactionDone(transaction: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
    transaction.oncomplete = () => resolve();
  });
}

function withCoverUri(record: WebBookRecord): LibraryBook {
  return {
    ...record.book,
    coverUri: record.cover ? URL.createObjectURL(record.cover) : undefined,
  };
}

export async function loadLibrary() {
  const database = await openDatabase();
  const transaction = database.transaction(STORE_NAME, 'readonly');
  const records = await requestResult<WebBookRecord[]>(transaction.objectStore(STORE_NAME).getAll());
  database.close();
  return records
    .map(withCoverUri)
    .sort((a, b) => b.importedAt.localeCompare(a.importedAt));
}

export async function loadBook(id: string) {
  const database = await openDatabase();
  const transaction = database.transaction(STORE_NAME, 'readonly');
  const record = await requestResult<WebBookRecord | undefined>(
    transaction.objectStore(STORE_NAME).get(id)
  );
  database.close();
  return record ? withCoverUri(record) : undefined;
}

export async function storeBook({ asset, bytes, metadata }: StoreBookInput): Promise<LibraryBook> {
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  const epub = new Blob([bytes.slice().buffer as ArrayBuffer], { type: 'application/epub+zip' });
  const cover = metadata.cover
    ? new Blob([metadata.cover.bytes.slice().buffer as ArrayBuffer], {
        type: metadata.cover.mediaType,
      })
    : undefined;
  const book: LibraryBook = {
    id,
    title: metadata.title,
    author: metadata.author,
    fileUri: `indexeddb://${id}`,
    fileName: asset.name,
    size: asset.size,
    importedAt: new Date().toISOString(),
  };
  const database = await openDatabase();
  const transaction = database.transaction(STORE_NAME, 'readwrite');
  transaction.objectStore(STORE_NAME).put({ book, epub, cover } satisfies WebBookRecord);
  await transactionDone(transaction);
  database.close();
  return withCoverUri({ book, epub, cover });
}

export async function saveLibrary() {}

export async function deleteStoredBook(book: LibraryBook) {
  if (book.coverUri?.startsWith('blob:')) URL.revokeObjectURL(book.coverUri);
  const database = await openDatabase();
  const transaction = database.transaction(STORE_NAME, 'readwrite');
  transaction.objectStore(STORE_NAME).delete(book.id);
  await transactionDone(transaction);
  database.close();
}

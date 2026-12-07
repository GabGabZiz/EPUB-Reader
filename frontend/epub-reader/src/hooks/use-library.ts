import { useEffect, useState } from 'react';

import { parseEpub } from '@/services/epub-parser';
import { pickEpubFiles } from '@/services/epub-picker';
import { readEpubBytes } from '@/services/epub-source';
import {
  deleteStoredBook,
  loadLibrary,
  saveLibrary,
  storeBook,
} from '@/services/library-storage';
import type { LibraryBook, PickedEpubAsset } from '@/types/library';

function isEpub(asset: PickedEpubAsset) {
  return (
    asset.name.toLocaleLowerCase().endsWith('.epub') || asset.mimeType === 'application/epub+zip'
  );
}

export function useLibrary() {
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isImporting, setIsImporting] = useState(false);

  useEffect(() => {
    let isMounted = true;

    loadLibrary()
      .then((storedBooks) => {
        if (isMounted) setBooks(storedBooks);
      })
      .catch(() => {
        if (isMounted) setMessage("We couldn't load your saved library.");
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  async function importBooks() {
    setIsImporting(true);
    setMessage(null);

    try {
      const assets = await pickEpubFiles();
      if (!assets) return;

      const validAssets = assets.filter(isEpub);
      let rejectedCount = assets.length - validAssets.length;
      let duplicateCount = 0;
      let readFailureCount = 0;
      let storageFailureCount = 0;
      let importedBooks = [...books];

      for (const asset of validAssets) {
        const duplicate = importedBooks.some(
          (book) => book.fileName === asset.name && book.size === asset.size
        );
        if (duplicate) {
          duplicateCount += 1;
          continue;
        }

        let bytes: Uint8Array<ArrayBufferLike>;
        try {
          bytes = await readEpubBytes(asset);
        } catch (error) {
          console.warn('EPUB_READ_FAILED', asset.name, error);
          readFailureCount += 1;
          continue;
        }

        let metadata;
        try {
          metadata = await parseEpub(bytes, asset.name);
        } catch (error) {
          console.warn('EPUB_PARSE_FAILED', asset.name, error);
          rejectedCount += 1;
          continue;
        }

        try {
          const book = await storeBook({ asset, bytes, metadata });
          importedBooks = [book, ...importedBooks];
        } catch (error) {
          console.warn('EPUB_STORAGE_FAILED', asset.name, error);
          storageFailureCount += 1;
        }
      }

      await saveLibrary(importedBooks);
      setBooks(importedBooks);

      const notices: string[] = [];
      if (rejectedCount > 0) {
        notices.push(`${rejectedCount} invalid EPUB ${rejectedCount === 1 ? 'file' : 'files'}`);
      }
      if (duplicateCount > 0) {
        notices.push(
          `${duplicateCount} ${duplicateCount === 1 ? 'book was' : 'books were'} already in your library`
        );
      }
      if (readFailureCount > 0) {
        notices.push(
          `${readFailureCount} ${readFailureCount === 1 ? 'file' : 'files'} could not be read`
        );
      }
      if (storageFailureCount > 0) {
        notices.push(
          `${storageFailureCount} ${storageFailureCount === 1 ? 'book' : 'books'} could not be saved`
        );
      }
      setMessage(notices.length > 0 ? `${notices.join(' · ')}.` : null);
    } catch {
      setMessage("We couldn't import the books. Please try again.");
    } finally {
      setIsImporting(false);
    }
  }

  async function removeBook(book: LibraryBook) {
    setMessage(null);
    try {
      const remainingBooks = books.filter((item) => item.id !== book.id);
      await deleteStoredBook(book);
      await saveLibrary(remainingBooks);
      setBooks(remainingBooks);
    } catch {
      setMessage("We couldn't remove the book from your library.");
    }
  }

  return { books, message, isLoading, isImporting, importBooks, removeBook };
}

import { Image } from 'expo-image';
import { Link, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { loadBook } from '@/services/library-storage';
import type { LibraryBook } from '@/types/library';

const ACCENT = '#6C5CE7';
const ACCENT_SOFT = '#EFEDFF';

function formatFileSize(size?: number) {
  if (size === undefined) return 'Unknown size';
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function formatImportDate(importedAt: string) {
  return new Date(importedAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function BookScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const bookId = Array.isArray(id) ? id[0] : id;
  const [book, setBook] = useState<LibraryBook>();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    let loadedBook: LibraryBook | undefined;

    if (!bookId) return;

    loadBook(bookId)
      .then((result) => {
        loadedBook = result;
        if (isMounted) setBook(result);
      })
      .catch(() => {
        if (isMounted) setBook(undefined);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
      if (loadedBook?.coverUri?.startsWith('blob:')) URL.revokeObjectURL(loadedBook.coverUri);
    };
  }, [bookId]);

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.topBar}>
          <Link href="/" dismissTo asChild>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to library"
              style={({ pressed }) => [
                styles.backButton,
                { backgroundColor: theme.backgroundElement },
                pressed && styles.pressed,
              ]}>
              <SymbolView
                name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
                tintColor={theme.text}
                size={22}
              />
            </Pressable>
          </Link>
          <ThemedText style={styles.topBarTitle}>Book details</ThemedText>
          <View style={styles.topBarSpacer} />
        </View>

        {bookId && isLoading ? (
          <View style={styles.stateContainer}>
            <ThemedText themeColor="textSecondary">Loading book...</ThemedText>
          </View>
        ) : !book ? (
          <View style={styles.stateContainer}>
            <SymbolView
              name={{ ios: 'exclamationmark.circle', android: 'error', web: 'error' }}
              tintColor={theme.textSecondary}
              size={38}
            />
            <ThemedText style={styles.stateTitle}>Book not found</ThemedText>
            <ThemedText style={styles.stateMessage} themeColor="textSecondary">
              This book may have been removed from your library.
            </ThemedText>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}>
            <View style={styles.bookHeader}>
              <View style={styles.cover}>
                {book.coverUri ? (
                  <Image source={book.coverUri} style={styles.coverImage} contentFit="cover" />
                ) : (
                  <SymbolView
                    name={{ ios: 'book.closed.fill', android: 'menu_book', web: 'menu_book' }}
                    tintColor={ACCENT}
                    size={54}
                  />
                )}
              </View>

              <View style={styles.titleGroup}>
                <ThemedText style={styles.eyebrow} themeColor="textSecondary">
                  EPUB BOOK
                </ThemedText>
                <ThemedText style={styles.title}>{book.title}</ThemedText>
                <ThemedText style={styles.author} themeColor="textSecondary">
                  {book.author ?? 'Unknown author'}
                </ThemedText>
              </View>
            </View>

            <View style={[styles.detailsCard, { backgroundColor: theme.backgroundElement }]}>
              <DetailRow label="File" value={book.fileName} />
              <View style={[styles.divider, { backgroundColor: theme.backgroundSelected }]} />
              <DetailRow label="Size" value={formatFileSize(book.size)} />
              <View style={[styles.divider, { backgroundColor: theme.backgroundSelected }]} />
              <DetailRow label="Added" value={formatImportDate(book.importedAt)} />
            </View>

            <View style={styles.readerReadyCard}>
              <View style={styles.readerReadyIcon}>
                <SymbolView
                  name={{ ios: 'text.book.closed.fill', android: 'auto_stories', web: 'auto_stories' }}
                  tintColor={ACCENT}
                  size={28}
                />
              </View>
              <View style={styles.readerReadyText}>
                <ThemedText style={styles.readerReadyTitle}>Ready for the reader</ThemedText>
                <ThemedText style={styles.readerReadyMessage} themeColor="textSecondary">
                  The next step is to render the book chapters on this screen.
                </ThemedText>
              </View>
            </View>
          </ScrollView>
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <ThemedText style={styles.detailLabel} themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText numberOfLines={2} style={styles.detailValue}>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  safeArea: { flex: 1 },
  topBar: {
    minHeight: 64,
    paddingHorizontal: Spacing.four,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.55 },
  topBarTitle: { fontSize: 16, lineHeight: 22, fontWeight: '800' },
  topBarSpacer: { width: 42 },
  stateContainer: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateTitle: { marginTop: Spacing.three, fontSize: 22, lineHeight: 29, fontWeight: '800' },
  stateMessage: { marginTop: Spacing.one, textAlign: 'center' },
  scrollContent: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.six,
  },
  bookHeader: {
    alignItems: 'center',
    gap: Spacing.four,
    flexDirection: Platform.select({ web: 'row', default: 'column' }),
  },
  cover: {
    width: 170,
    height: 240,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: ACCENT_SOFT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverImage: { width: '100%', height: '100%' },
  titleGroup: { flex: Platform.select({ web: 1, default: undefined }), alignItems: 'center' },
  eyebrow: { fontSize: 11, lineHeight: 16, fontWeight: '800', letterSpacing: 1.5 },
  title: {
    marginTop: Spacing.two,
    fontSize: Platform.select({ web: 40, default: 32 }),
    lineHeight: Platform.select({ web: 48, default: 39 }),
    fontWeight: '800',
    textAlign: 'center',
  },
  author: { marginTop: Spacing.two, fontSize: 17, lineHeight: 24, textAlign: 'center' },
  detailsCard: { marginTop: Spacing.five, borderRadius: 20, paddingHorizontal: Spacing.three },
  detailRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  detailLabel: { width: 54, fontSize: 13, lineHeight: 18, fontWeight: '700' },
  detailValue: { flex: 1, fontSize: 14, lineHeight: 20, textAlign: 'right' },
  divider: { height: StyleSheet.hairlineWidth },
  readerReadyCard: {
    marginTop: Spacing.three,
    borderWidth: 1,
    borderColor: `${ACCENT}55`,
    borderRadius: 20,
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  readerReadyIcon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: ACCENT_SOFT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  readerReadyText: { flex: 1 },
  readerReadyTitle: { fontSize: 15, lineHeight: 21, fontWeight: '800' },
  readerReadyMessage: { marginTop: 2, fontSize: 13, lineHeight: 19 },
});

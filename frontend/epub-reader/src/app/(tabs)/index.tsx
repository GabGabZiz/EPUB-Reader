import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useLibrary } from '@/hooks/use-library';
import { useTheme } from '@/hooks/use-theme';

const ACCENT = '#6C5CE7';
const ACCENT_DARK = '#5445CE';
const ACCENT_SOFT = '#EFEDFF';
const SUCCESS = '#18794E';

function formatFileSize(size?: number) {
  if (size === undefined) return 'Unknown size';
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export default function LibraryScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { books, message, isLoading, isImporting, importBooks, removeBook } = useLibrary();

  return (
    <ThemedView style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.content}>
            <View style={styles.header}>
              <View style={styles.logoMark}>
                <SymbolView
                  name={{ ios: 'books.vertical.fill', android: 'library_books', web: 'library_books' }}
                  tintColor={ACCENT}
                  size={24}
                />
              </View>
              <View style={styles.headerText}>
                <ThemedText style={styles.brand}>EPUB Reader</ThemedText>
                <ThemedText style={styles.eyebrow} themeColor="textSecondary">
                  MY LIBRARY
                </ThemedText>
              </View>
              {books.length > 0 && (
                <View style={[styles.counter, { backgroundColor: theme.backgroundElement }]}>
                  <ThemedText style={styles.counterText}>
                    {books.length} {books.length === 1 ? 'book' : 'books'}
                  </ThemedText>
                </View>
              )}
            </View>

            <View style={styles.hero}>
              <ThemedText style={styles.title}>Your next read starts here.</ThemedText>
              <ThemedText style={styles.description} themeColor="textSecondary">
                Import your EPUB books and keep them together to read whenever you want.
              </ThemedText>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Select EPUB files"
              disabled={isImporting || isLoading}
              onPress={importBooks}
              style={({ pressed }) => [
                styles.uploadCard,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: pressed ? ACCENT : `${ACCENT}66`,
                },
                pressed && styles.pressedCard,
              ]}>
              <View style={styles.uploadIconWrap}>
                <SymbolView
                  name={{ ios: 'arrow.up.doc.fill', android: 'upload_file', web: 'upload_file' }}
                  tintColor={ACCENT}
                  size={36}
                />
              </View>
              <ThemedText style={styles.uploadTitle}>
                {isImporting ? 'Saving your books...' : 'Add your books'}
              </ThemedText>
              <ThemedText style={styles.uploadDescription} themeColor="textSecondary">
                Select one or more EPUB files from your device.
              </ThemedText>
              <View style={[styles.primaryButton, (isImporting || isLoading) && styles.disabledButton]}>
                <SymbolView
                  name={{ ios: 'plus', android: 'add', web: 'add' }}
                  tintColor="#FFFFFF"
                  size={19}
                />
                <ThemedText style={styles.primaryButtonText}>Select EPUB files</ThemedText>
              </View>
              <ThemedText style={styles.formatHint} themeColor="textSecondary">
                Supported format: .epub
              </ThemedText>
            </Pressable>

            {message && (
              <View style={[styles.message, { backgroundColor: theme.backgroundElement }]}>
                <SymbolView
                  name={{ ios: 'info.circle.fill', android: 'info', web: 'info' }}
                  tintColor={ACCENT}
                  size={18}
                />
                <ThemedText style={styles.messageText}>{message}</ThemedText>
              </View>
            )}

            {books.length > 0 ? (
              <View style={styles.booksSection}>
                <View style={styles.sectionHeader}>
                  <View>
                    <ThemedText style={styles.sectionTitle}>Recently added</ThemedText>
                    <ThemedText style={styles.sectionSubtitle} themeColor="textSecondary">
                      Safely stored in your library.
                    </ThemedText>
                  </View>
                  <View style={styles.readyPill}>
                    <SymbolView
                      name={{
                        ios: 'checkmark.circle.fill',
                        android: 'check_circle',
                        web: 'check_circle',
                      }}
                      tintColor={SUCCESS}
                      size={16}
                    />
                    <ThemedText style={styles.readyText}>Saved</ThemedText>
                  </View>
                </View>

                <View style={styles.bookList}>
                  {books.map((book) => (
                    <View
                      key={book.id}
                      style={[styles.bookRow, { borderColor: theme.backgroundElement }]}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Open ${book.title}`}
                        onPress={() =>
                          router.push({ pathname: '/book/[id]', params: { id: book.id } })
                        }
                        style={({ pressed }) => [styles.bookLink, pressed && styles.pressedBook]}>
                        <View style={styles.bookCover}>
                          {book.coverUri ? (
                            <Image
                              source={book.coverUri}
                              style={styles.coverImage}
                              contentFit="cover"
                            />
                          ) : (
                            <SymbolView
                              name={{
                                ios: 'book.closed.fill',
                                android: 'menu_book',
                                web: 'menu_book',
                              }}
                              tintColor={ACCENT}
                              size={24}
                            />
                          )}
                        </View>
                        <View style={styles.bookInfo}>
                          <ThemedText numberOfLines={1} style={styles.bookName}>
                            {book.title}
                          </ThemedText>
                          <ThemedText
                            numberOfLines={1}
                            style={styles.bookMeta}
                            themeColor="textSecondary">
                            {book.author ? `${book.author} · ` : ''}EPUB · {formatFileSize(book.size)}
                          </ThemedText>
                        </View>
                        <View style={styles.bookChevron}>
                          <SymbolView
                            name={{
                              ios: 'chevron.right',
                              android: 'chevron_right',
                              web: 'chevron_right',
                            }}
                            tintColor={theme.textSecondary}
                            size={18}
                          />
                        </View>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${book.title}`}
                        hitSlop={10}
                        onPress={() => removeBook(book)}
                        style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}>
                        <SymbolView
                          name={{ ios: 'xmark', android: 'close', web: 'close' }}
                          tintColor={theme.textSecondary}
                          size={18}
                        />
                      </Pressable>
                    </View>
                  ))}
                </View>
              </View>
            ) : isLoading ? (
              <View style={styles.loadingState}>
                <ThemedText style={styles.loadingText} themeColor="textSecondary">
                  Loading your library...
                </ThemedText>
              </View>
            ) : (
              <View style={styles.featureRow}>
                <Feature icon="lock" title="Stored on your device" />
                <View style={[styles.featureDivider, { backgroundColor: theme.backgroundElement }]} />
                <Feature icon="bolt" title="Fast import" />
                <View style={[styles.featureDivider, { backgroundColor: theme.backgroundElement }]} />
                <Feature icon="devices" title="Ready to read" />
              </View>
            )}
          </View>
        </SafeAreaView>
      </ScrollView>
    </ThemedView>
  );
}

type FeatureProps = {
  icon: 'lock' | 'bolt' | 'devices';
  title: string;
};

function Feature({ icon, title }: FeatureProps) {
  const names = {
    lock: { ios: 'lock.fill' as const, android: 'lock' as const, web: 'lock' as const },
    bolt: { ios: 'bolt.fill' as const, android: 'bolt' as const, web: 'bolt' as const },
    devices: { ios: 'iphone' as const, android: 'devices' as const, web: 'devices' as const },
  };

  return (
    <View style={styles.feature}>
      <SymbolView name={names[icon]} tintColor={ACCENT} size={20} />
      <ThemedText style={styles.featureText} themeColor="textSecondary">
        {title}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  safeArea: {
    flex: 1,
    alignItems: 'center',
    paddingBottom: BottomTabInset + Spacing.four,
    paddingTop: Platform.select({ web: 88, default: Spacing.two }),
  },
  content: { width: '100%', maxWidth: MaxContentWidth, paddingHorizontal: Spacing.four },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.six },
  logoMark: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.three,
    backgroundColor: ACCENT_SOFT,
  },
  headerText: { flex: 1 },
  brand: { fontSize: 18, lineHeight: 24, fontWeight: '800' },
  eyebrow: { fontSize: 10, lineHeight: 15, fontWeight: '800', letterSpacing: 1.6 },
  counter: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  counterText: { fontSize: 12, lineHeight: 16, fontWeight: '700' },
  hero: { alignItems: 'center', marginBottom: Spacing.five },
  title: {
    maxWidth: 620,
    fontSize: Platform.select({ web: 46, default: 36 }),
    lineHeight: Platform.select({ web: 54, default: 43 }),
    fontWeight: '800',
    letterSpacing: -1.4,
    textAlign: 'center',
  },
  description: {
    maxWidth: 530,
    marginTop: Spacing.three,
    fontSize: 17,
    lineHeight: 26,
    fontWeight: '400',
    textAlign: 'center',
  },
  uploadCard: {
    minHeight: 340,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.five,
  },
  pressedCard: { transform: [{ scale: 0.995 }] },
  uploadIconWrap: {
    width: 74,
    height: 74,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ACCENT_SOFT,
    marginBottom: Spacing.three,
  },
  uploadTitle: { fontSize: 24, lineHeight: 32, fontWeight: '800', textAlign: 'center' },
  uploadDescription: {
    maxWidth: 390,
    marginTop: Spacing.one,
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '400',
    textAlign: 'center',
  },
  primaryButton: {
    minHeight: 50,
    marginTop: Spacing.four,
    paddingHorizontal: Spacing.four,
    borderRadius: 16,
    backgroundColor: ACCENT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    shadowColor: ACCENT_DARK,
    shadowOpacity: 0.24,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
  },
  disabledButton: { opacity: 0.65 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 15, lineHeight: 20, fontWeight: '800' },
  formatHint: { marginTop: Spacing.three, fontSize: 12, lineHeight: 18, fontWeight: '500' },
  message: {
    marginTop: Spacing.three,
    borderRadius: 14,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  messageText: { flex: 1, fontSize: 13, lineHeight: 19 },
  booksSection: { marginTop: Spacing.five },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    marginBottom: Spacing.three,
  },
  sectionTitle: { fontSize: 20, lineHeight: 27, fontWeight: '800' },
  sectionSubtitle: { fontSize: 13, lineHeight: 19, fontWeight: '400' },
  readyPill: {
    backgroundColor: '#E9F9F0',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  readyText: { color: SUCCESS, fontSize: 12, lineHeight: 16, fontWeight: '800' },
  bookList: { gap: Spacing.two },
  bookRow: {
    width: '100%',
    minHeight: 80,
    borderWidth: 1,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  bookLink: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    minHeight: 78,
    paddingLeft: 12,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
  },
  pressedBook: { opacity: 0.65, backgroundColor: ACCENT_SOFT },
  bookCover: {
    flexShrink: 0,
    width: 48,
    height: 56,
    borderRadius: 12,
    backgroundColor: ACCENT_SOFT,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  coverImage: { width: '100%', height: '100%' },
  bookInfo: { flexGrow: 1, flexShrink: 1, minWidth: 0, paddingHorizontal: 12 },
  bookName: { fontSize: 15, lineHeight: 21, fontWeight: '700' },
  bookMeta: { marginTop: 2, fontSize: 12, lineHeight: 17, fontWeight: '400' },
  bookChevron: { width: 24, flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
  removeButton: {
    width: 48,
    flexShrink: 0,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.55 },
  featureRow: {
    marginTop: Spacing.five,
    paddingHorizontal: Spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  feature: { flex: 1, alignItems: 'center', gap: 7 },
  featureText: { fontSize: 11, lineHeight: 16, fontWeight: '600', textAlign: 'center' },
  featureDivider: { width: 1, height: 30 },
  loadingState: { alignItems: 'center', paddingVertical: Spacing.five },
  loadingText: { fontSize: 13, lineHeight: 19, fontWeight: '500' },
});

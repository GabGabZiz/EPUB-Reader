import { Directory, File, Paths } from 'expo-file-system';
import { copyAsync } from 'expo-file-system/legacy';

import type { PickedEpubAsset } from '@/types/library';

const importDirectory = new Directory(Paths.cache, 'epub-imports');

function ensureImportDirectory() {
  if (!importDirectory.exists) importDirectory.create({ intermediates: true });
}

export async function readEpubBytes(asset: PickedEpubAsset) {
  try {
    return await new File(asset.uri).bytes();
  } catch {
    // Expo Go 58 on Android does not grant the new API access to DocumentPicker's
    // temporary directory. The legacy copy API accepts that URI and lets us move
    // the file into this experience's own directory.
    console.info('EPUB_READ_USING_LEGACY_COPY', asset.name);
    ensureImportDirectory();
    const temporaryFile = new File(
      importDirectory,
      `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.epub`
    );

    try {
      await copyAsync({ from: asset.uri, to: temporaryFile.uri });
      return await temporaryFile.bytes();
    } finally {
      if (temporaryFile.exists) temporaryFile.delete();
    }
  }
}

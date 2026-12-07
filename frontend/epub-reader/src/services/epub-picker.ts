import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import type { PickedEpubAsset } from '@/types/library';

export async function pickEpubFiles(): Promise<PickedEpubAsset[] | null> {
  if (Platform.OS === 'android') {
    const result = await File.pickFileAsync({
      multipleFiles: true,
      mimeTypes: '*/*',
    });
    if (result.canceled) return null;

    return result.result.map((file) => ({
      name: file.name,
      size: file.size || undefined,
      uri: file.uri,
      mimeType: file.type || undefined,
      lastModified: file.lastModified || undefined,
    }));
  }

  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/epub+zip', 'application/octet-stream'],
    multiple: true,
    copyToCacheDirectory: true,
  });
  return result.canceled ? null : result.assets;
}

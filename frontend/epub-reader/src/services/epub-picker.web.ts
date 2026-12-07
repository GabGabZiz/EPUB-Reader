import * as DocumentPicker from 'expo-document-picker';

import type { PickedEpubAsset } from '@/types/library';

export async function pickEpubFiles(): Promise<PickedEpubAsset[] | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/epub+zip', 'application/octet-stream'],
    multiple: true,
  });
  return result.canceled ? null : result.assets;
}

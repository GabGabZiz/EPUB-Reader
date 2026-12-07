import type { PickedEpubAsset } from '@/types/library';

export async function readEpubBytes(asset: PickedEpubAsset) {
  if (asset.file) return new Uint8Array(await asset.file.arrayBuffer());
  const response = await fetch(asset.uri);
  return new Uint8Array(await response.arrayBuffer());
}

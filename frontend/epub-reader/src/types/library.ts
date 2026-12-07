export type PickedEpubAsset = {
  name: string;
  size?: number;
  uri: string;
  mimeType?: string;
  lastModified?: number;
  file?: globalThis.File;
};

export type LibraryBook = {
  id: string;
  title: string;
  author?: string;
  coverUri?: string;
  fileUri: string;
  fileName: string;
  size?: number;
  importedAt: string;
};

export type EpubCover = {
  bytes: Uint8Array<ArrayBufferLike>;
  mediaType: string;
  extension: string;
};

export type EpubMetadata = {
  title: string;
  author?: string;
  cover?: EpubCover;
};

export type StoreBookInput = {
  asset: PickedEpubAsset;
  bytes: Uint8Array<ArrayBufferLike>;
  metadata: EpubMetadata;
};

import { XMLParser } from 'fast-xml-parser';
import JSZip from 'jszip';

import type { EpubMetadata } from '@/types/library';

type XmlNode = Record<string, unknown>;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '',
  removeNSPrefix: true,
  trimValues: true,
});

function asArray<T>(value: T | T[] | undefined): T[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

function asNode(value: unknown): XmlNode | undefined {
  return value !== null && typeof value === 'object' ? (value as XmlNode) : undefined;
}

function textOf(value: unknown): string | undefined {
  if (typeof value === 'string' || typeof value === 'number') return String(value).trim();
  const node = asNode(value);
  const text = node?.['#text'];
  return typeof text === 'string' || typeof text === 'number' ? String(text).trim() : undefined;
}

function attribute(node: XmlNode | undefined, name: string): string | undefined {
  const value = node?.[name];
  return typeof value === 'string' || typeof value === 'number' ? String(value) : undefined;
}

function archivePath(baseFile: string, relativePath: string) {
  const decodedPath = (() => {
    try {
      return decodeURIComponent(relativePath);
    } catch {
      return relativePath;
    }
  })();
  const parts = [...baseFile.split('/').slice(0, -1), ...decodedPath.split('/')];
  const normalized: string[] = [];

  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') normalized.pop();
    else normalized.push(part);
  }

  return normalized.join('/');
}

function extensionFor(mediaType: string, href: string) {
  const fromHref = href.split(/[?#]/)[0].match(/\.([a-z0-9]+)$/i)?.[1];
  if (fromHref) return fromHref.toLowerCase();
  if (mediaType === 'image/png') return 'png';
  if (mediaType === 'image/webp') return 'webp';
  if (mediaType === 'image/svg+xml') return 'svg';
  return 'jpg';
}

export async function parseEpub(bytes: Uint8Array<ArrayBufferLike>, fallbackFileName: string) {
  const zip = await JSZip.loadAsync(bytes);
  const containerFile = zip.file('META-INF/container.xml');
  if (!containerFile) throw new Error('EPUB_CONTAINER_MISSING');

  const container = asNode(parser.parse(await containerFile.async('text')))?.container;
  const rootfiles = asNode(asNode(container)?.rootfiles)?.rootfile;
  const rootfile = asNode(asArray(rootfiles)[0]);
  const packagePath = attribute(rootfile, 'full-path');
  if (!packagePath) throw new Error('EPUB_PACKAGE_MISSING');

  const packageFile = zip.file(packagePath);
  if (!packageFile) throw new Error('EPUB_PACKAGE_UNREADABLE');

  const packageDocument = asNode(parser.parse(await packageFile.async('text')))?.package;
  const packageNode = asNode(packageDocument);
  const metadata = asNode(packageNode?.metadata);
  const title = textOf(metadata?.title) || fallbackFileName.replace(/\.epub$/i, '');
  const author = textOf(asArray(metadata?.creator)[0]);
  const manifest = asNode(packageNode?.manifest);
  const manifestItems = asArray(manifest?.item).map(asNode).filter(Boolean) as XmlNode[];
  const metaItems = asArray(metadata?.meta).map(asNode).filter(Boolean) as XmlNode[];

  const legacyCoverId = metaItems.find((item) => attribute(item, 'name') === 'cover');
  const coverId = attribute(legacyCoverId, 'content');
  const coverItem = manifestItems.find((item) => {
    const properties = attribute(item, 'properties')?.split(/\s+/) ?? [];
    return properties.includes('cover-image') || (coverId && attribute(item, 'id') === coverId);
  });
  const coverHref = attribute(coverItem, 'href');
  const coverMediaType = attribute(coverItem, 'media-type') || 'image/jpeg';

  let cover: EpubMetadata['cover'];
  if (coverHref) {
    const coverFile = zip.file(archivePath(packagePath, coverHref));
    if (coverFile) {
      cover = {
        bytes: await coverFile.async('uint8array'),
        mediaType: coverMediaType,
        extension: extensionFor(coverMediaType, coverHref),
      };
    }
  }

  return { title, author, cover } satisfies EpubMetadata;
}

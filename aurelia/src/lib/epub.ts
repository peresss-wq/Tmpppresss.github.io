import ePub from 'epubjs';
import JSZip from 'jszip';
import type { ImportedBook } from './storage';

export async function parseEpub(file: File): Promise<ImportedBook> {
  if (!file.name.toLowerCase().endsWith('.epub')) throw new Error('Please choose an .epub file.');
  if (file.size > 100 * 1024 * 1024) throw new Error('This file is over the 100 MB import limit.');
  const buffer = await file.arrayBuffer();
  let zip: JSZip;
  try { zip = await JSZip.loadAsync(buffer); } catch { throw new Error('This file is not a valid EPUB archive.'); }
  const expanded = Object.values(zip.files).reduce((total, entry) => total + ((entry as unknown as {_data?: {uncompressedSize?: number}})._data?.uncompressedSize || 0), 0);
  if (expanded > 300 * 1024 * 1024) throw new Error('This EPUB expands beyond the 300 MB safety limit.');
  const containerFile = zip.file('META-INF/container.xml');
  if (!containerFile) throw new Error('This EPUB is missing its container file.');
  const container = new DOMParser().parseFromString(await containerFile.async('string'), 'application/xml');
  const root = container.getElementsByTagNameNS('*', 'rootfile')[0]?.getAttribute('full-path');
  if (container.querySelector('parsererror') || !root || !zip.file(root)) throw new Error('This EPUB has an invalid or missing package document.');
  const opf = new DOMParser().parseFromString(await zip.file(root)!.async('string'), 'application/xml');
  if (opf.querySelector('parsererror') || !opf.getElementsByTagNameNS('*', 'itemref').length) throw new Error('This EPUB has no valid reading order.');
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  const id = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  const book = ePub();
  let opened: Promise<unknown> | undefined;
  try {
    opened = book.open(buffer, 'binary').then(() => book.ready);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try { await Promise.race([opened, new Promise<never>((_, reject) => {timer = setTimeout(() => reject(new Error('This EPUB took too long to open and may be unsupported.')), 20000);})]); }
    finally { if (timer) clearTimeout(timer); }
    const metadata = await book.loaded.metadata;
    if (!book.spine || !book.spine.first()) throw new Error('This EPUB has no readable chapters.');
    let cover: Blob | undefined;
    try { const url = await book.coverUrl(); if (url) { const response = await fetch(url); if (response.ok) cover = await response.blob(); } } catch { /* Books can have no cover. */ }
    return { id, title: metadata.title?.trim() || file.name.replace(/\.epub$/i, ''), author: metadata.creator?.trim() || 'Unknown author', language: metadata.language || '', description: metadata.description || '', file: buffer, cover, addedAt: Date.now(), favorite: false };
  } finally { if (opened) opened.then(() => book.destroy(), () => book.destroy()); else book.destroy(); }
}

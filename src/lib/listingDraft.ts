"use client";

/**
 * An unfinished listing, kept on this device so the sell form survives a page reload
 * (some phones reload the page after the camera or gallery opens).
 * Text goes in localStorage; photos and papers go in IndexedDB, which can hold files.
 * Everything is per user and is thrown away after a week or once the listing is submitted.
 */

const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const DB_NAME = "nambuyer-drafts";
const STORE = "listing-files";

export type DraftText<F, S> = { step: number; formData: F; swap: S; ownerConfirmed: boolean };
export type DraftFiles = { photos: File[]; papers: File[]; carCheck: File[] };
export type Draft<F, S> = DraftText<F, S> & DraftFiles;

const textKey = (userId: string) => `nb-listing-draft:${userId}`;

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === "undefined") return resolve(null);
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest | null): Promise<T | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, mode);
      const req = run(tx.objectStore(STORE));
      tx.oncomplete = () => {
        db.close();
        resolve((req?.result as T) ?? null);
      };
      tx.onerror = tx.onabort = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

/** The saved draft for this user, or null if there is none (or it is too old). */
export async function loadDraft<F, S>(userId: string): Promise<Draft<F, S> | null> {
  let text: (DraftText<F, S> & { savedAt: number }) | null = null;
  try {
    const raw = localStorage.getItem(textKey(userId));
    text = raw ? JSON.parse(raw) : null;
  } catch {
    text = null;
  }
  if (!text) return null;
  if (!text.savedAt || Date.now() - text.savedAt > MAX_AGE_MS) {
    await clearDraft(userId);
    return null;
  }
  const files = await withStore<DraftFiles>("readonly", (s) => s.get(userId));
  return {
    step: text.step,
    formData: text.formData,
    swap: text.swap,
    ownerConfirmed: text.ownerConfirmed,
    photos: files?.photos ?? [],
    papers: files?.papers ?? [],
    carCheck: files?.carCheck ?? [],
  };
}

export function saveDraftText<F, S>(userId: string, text: DraftText<F, S>) {
  try {
    localStorage.setItem(textKey(userId), JSON.stringify({ ...text, savedAt: Date.now() }));
  } catch {
    // Storage full or blocked (private browsing): the form still works, just without a draft
  }
}

export async function saveDraftFiles(userId: string, files: DraftFiles) {
  await withStore("readwrite", (s) => s.put(files, userId));
}

export async function clearDraft(userId: string) {
  try {
    localStorage.removeItem(textKey(userId));
  } catch {}
  await withStore("readwrite", (s) => s.delete(userId));
}

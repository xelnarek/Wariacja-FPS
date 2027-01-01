// The synchronous journal survives a tab closing mid-transaction. IndexedDB
// keeps a second copy, and handles browsers with a small localStorage quota.
const key = 'ember_midrun_v2';
let database: Promise<IDBDatabase> | undefined;
let fallback: string | null = null;
let revision = 0;
let localWriteFailed = false;
let recovery: Promise<void> | undefined;

function openDatabase() {
  return database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('ember-abyss', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('checkpoints');
    req.onsuccess = () => resolve(req.result);
    req.onerror = req.onblocked = () => reject(req.error);
  });
}

export function recoverCheckpoint(): Promise<void> {
  // The startup timeout and the UI observe the same in-flight recovery.
  return recovery ??= recover();
}

async function recover(): Promise<void> {
  const initialRevision = revision;
  try {
    const db = await openDatabase();
    const raw = await new Promise<string | undefined>((resolve, reject) => {
      const req = db.transaction('checkpoints').objectStore('checkpoints').get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    if (revision !== initialRevision || fallback !== null) return;
    // Never let an old backup override a local journal, including a tombstone.
    let journal: string | null = null;
    try { journal=localStorage.getItem(key); } catch { /* disabled */ }
    fallback = journal ?? (typeof raw === 'string' ? raw : null);
  } catch { /* IndexedDB is optional in private windows. */ }
}

export function readCheckpoint(): string | null {
  if (localWriteFailed) return fallback;
  try { return localStorage.getItem(key) ?? fallback; }
  catch { return fallback; }
}

export function writeCheckpoint(raw: string | null) {
  // A tombstone prevents recovery of a previously completed run.
  revision++;
  fallback = raw ?? '';
  try { localStorage.setItem(key, fallback); localWriteFailed=false; }
  catch {
    localWriteFailed=true;
    try { localStorage.removeItem(key); } catch { /* storage disabled */ }
  }
  void openDatabase().then(db => {
    const store = db.transaction('checkpoints', 'readwrite').objectStore('checkpoints');
    // Retain a persistent tombstone even if localStorage was cleared.
    store.put(raw ?? '', key);
  }).catch(() => { /* Synchronous journal remains available. */ });
}

// The synchronous journal survives a tab closing mid-transaction. IndexedDB
// keeps a second copy, and handles browsers with a small localStorage quota.
const key = 'ember_midrun_v2';
let database: Promise<IDBDatabase> | undefined;
let fallback: string | null = null;

function openDatabase() {
  return database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('ember-abyss', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('checkpoints');
    req.onsuccess = () => resolve(req.result);
    req.onerror = req.onblocked = () => reject(req.error);
  });
}

export async function recoverCheckpoint(): Promise<void> {
  try {
    const db = await openDatabase();
    const raw = await new Promise<string | undefined>((resolve, reject) => {
      const req = db.transaction('checkpoints').objectStore('checkpoints').get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    if (raw && !fallback) fallback = raw;
  } catch { /* IndexedDB is optional in private windows. */ }
}

export function readCheckpoint(): string | null {
  try { return localStorage.getItem(key) ?? fallback; }
  catch { return fallback; }
}

export function writeCheckpoint(raw: string | null) {
  // A tombstone prevents recovery of a previously completed run.
  fallback = raw ?? '';
  try { localStorage.setItem(key, fallback); }
  catch {
    try { localStorage.removeItem(key); } catch { /* storage disabled */ }
  }
  void openDatabase().then(db => {
    const store = db.transaction('checkpoints', 'readwrite').objectStore('checkpoints');
    if (raw === null) store.delete(key);
    else store.put(raw, key);
  }).catch(() => { /* Synchronous journal remains available. */ });
}

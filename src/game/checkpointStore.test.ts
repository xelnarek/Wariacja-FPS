import { beforeEach, afterEach, test, expect, vi } from 'vitest';

let journal: Map<string,string>;
let finishRead: (value: string|undefined) => void;
let writes: string[];
function mockIdb() {
  const request: any={};
  const read: any={};
  const db={transaction:()=>({objectStore:()=>({get:()=>read,put:(v:string)=>writes.push(v),delete:()=>writes.push('DELETE')})})};
  vi.stubGlobal('indexedDB',{open:()=>{queueMicrotask(()=>{request.result=db;request.onsuccess();});return request;}});
  finishRead=(value)=>{read.result=value;read.onsuccess();};
}
beforeEach(()=>{
  vi.resetModules();journal=new Map();writes=[];
  vi.stubGlobal('localStorage',{getItem:(k:string)=>journal.get(k)??null,setItem:(k:string,v:string)=>journal.set(k,v),removeItem:(k:string)=>journal.delete(k)});
  mockIdb();
});
afterEach(()=>vi.unstubAllGlobals());

test('late backup recovery remains available to UI subscribers',async()=>{
  const store=await import('./checkpointStore');
  const first=store.recoverCheckpoint(); await Promise.resolve(); await Promise.resolve();
  expect(store.readCheckpoint()).toBeNull();
  const second=store.recoverCheckpoint(); expect(second).toBe(first);
  finishRead('older-run');await first;expect(store.readCheckpoint()).toBe('older-run');
});
test('pending recovery cannot resurrect a finished run or override a new session',async()=>{
  const store=await import('./checkpointStore');const pending=store.recoverCheckpoint();await Promise.resolve();await Promise.resolve();
  store.writeCheckpoint(null);finishRead('old-run');await pending;await Promise.resolve();
  expect(store.readCheckpoint()).toBe('');expect(writes).toContain('');expect(writes).not.toContain('DELETE');
  store.writeCheckpoint('new-run');await Promise.resolve();expect(store.readCheckpoint()).toBe('new-run');
});
test('local tombstone beats stale IndexedDB even after delayed recovery',async()=>{
  journal.set('ember_midrun_v2','');const store=await import('./checkpointStore');const recovery=store.recoverCheckpoint();await Promise.resolve();await Promise.resolve();
  finishRead('stale-run');await recovery;expect(store.readCheckpoint()).toBe('');
  journal.delete('ember_midrun_v2');expect(store.readCheckpoint()).toBe('');
});
test('rapid writes while the database opens persist only the latest checkpoint',async()=>{
  const store=await import('./checkpointStore');
  store.writeCheckpoint('first');
  store.writeCheckpoint('second');
  store.writeCheckpoint('last');
  await Promise.resolve();await Promise.resolve();await Promise.resolve();
  expect(store.readCheckpoint()).toBe('last');
  expect(writes).toEqual(['last']);
});

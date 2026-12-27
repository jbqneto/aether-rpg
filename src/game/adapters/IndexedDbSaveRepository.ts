import { envelope, restore, type SaveRepository } from '../application/save';
import type { Progress } from '../domain/progress';

export class IndexedDbSaveRepository implements SaveRepository {
  private db?: IDBDatabase;
  async load() {
    this.db = await new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open('aether', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('slots');
      r.onsuccess = () => resolve(r.result);
      r.onerror = r.onblocked = () => reject(Error('Armazenamento indisponível'));
    });
    const store = this.db.transaction('slots').objectStore('slots');
    const value = await new Promise<unknown>((resolve, reject) => {
      const r = store.get('main');
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    return restore(value);
  }
  private write(data?: Progress) {
    return new Promise<void>((resolve, reject) => {
      if (!this.db) throw Error('Banco fechado');
      const tx = this.db.transaction('slots', 'readwrite');
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
      const store = tx.objectStore('slots');
      if (data) store.put(envelope(data), 'main');
      else store.delete('main');
    });
  }
  save(data: Progress) {
    return this.write(data);
  }
  delete() {
    return this.write();
  }
}

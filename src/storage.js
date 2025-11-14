/**
 * IndexedDB storage layer for BVFS.
 * Handles all persistence operations.
 */
export class IDBStorage {
  /**
   * @param {string} [dbName='bvfs']
   * @param {string} [storeName='files']
   */
  constructor(dbName = 'bvfs', storeName = 'files') {
    this.dbName = dbName;
    this.storeName = storeName;
  }

  /** @returns {Promise<void>} */
  async init() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(this.dbName, 1);
      req.onupgradeneeded = () =>
        req.result.createObjectStore(this.storeName, { keyPath: 'path' });
      req.onsuccess = () => {
        this.db = req.result;
        resolve();
      };
      req.onerror = () => reject(req.error);
    });
  }

  /**
   * @param {{path: string, type: string, data: string, mtime: number}} entry
   * @returns {Promise<void>}
   */
  async put(entry) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(this.storeName, 'readwrite');
      tx.objectStore(this.storeName).put(entry);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  }

  /**
   * @param {string} path
   * @returns {Promise<any>}
   */
  async get(path) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(this.storeName, 'readonly');
      const req = tx.objectStore(this.storeName).get(path);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  /**
   * @param {string} path
   * @returns {Promise<void>}
   */
  async delete(path) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(this.storeName, 'readwrite');
      tx.objectStore(this.storeName).delete(path);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  }

  /** @returns {Promise<any[]>} */
  async list() {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(this.storeName, 'readonly');
      const req = tx.objectStore(this.storeName).getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
}
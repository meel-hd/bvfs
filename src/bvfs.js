import { IDBStorage } from './storage.js';
import { Cache } from './cache.js';

/**
 * Virtual filesystem for browsers.
 * IndexedDB backend + caching + optional encryption.
 * Supports directory metadata and stat info.
 */
export class VirtualFS {
  /**
   * @param {{ encryptor?: { encrypt(data: any): string, decrypt(data: string): any }, maxCacheSize?: number }} [options]
   */
  constructor({ encryptor, maxCacheSize } = {}) {
    this.encryptor = encryptor || null;
    this.cache = new Cache(maxCacheSize);
    this.store = new IDBStorage();
  }

  /** @returns {Promise<void>} */
  async init() {
    await this.store.init();
    // Ensure root directory exists
    try { await this.stat('/'); }
    catch { await this.mkdir('/'); }
  }

  /**
   * Create a directory entry.
   * @param {string} path
   * @returns {Promise<void>}
   */
  async mkdir(path) {
    if (!path.startsWith('/')) throw new Error('Path must start with "/"');
    if (await this.store.get(path)) throw new Error('Directory already exists');
    const entry = { path, type: 'dir', data: null, mtime: Date.now() };
    this.cache.set(path, entry);
    await this.store.put(entry);
  }

  /**
   * Remove a directory (must be empty unless recursive).
   * @param {string} path
   * @param {{ recursive?: boolean }} [options]
   * @returns {Promise<void>}
   */
  async rmdir(path, { recursive = false } = {}) {
    const contents = await this.readdir(path);
    if (contents.length && !recursive) {
      throw new Error('Directory not empty');
    }
    for (const name of contents) {
      const childPath = path.endsWith('/') ? `${path}${name}` : `${path}/${name}`;
      const stat = await this.stat(childPath);
      if (stat.type === 'dir') {
        await this.rmdir(childPath, { recursive });
      } else {
        await this.deleteFile(childPath);
      }
    }
    this.cache.delete(path);
    await this.store.delete(path);
  }

  /**
   * Create or overwrite a file.
   * @param {string} path
   * @param {any} data
   * @returns {Promise<void>}
   */
  async writeFile(path, data) {
    const dir = path.substring(0, path.lastIndexOf('/')) || '/';
    const parent = await this.store.get(dir);
    if (!parent || parent.type !== 'dir') {
      throw new Error(`Parent directory "${dir}" does not exist`);
    }
    const rawData = this.encryptor ? this.encryptor.encrypt(data) : JSON.stringify(data);
    const entry = { path, type: 'file', data: rawData, mtime: Date.now() };
    this.cache.set(path, entry);
    await this.store.put(entry);
  }

  /**
   * Read file data.
   * @param {string} path
   * @returns {Promise<any>}
   */
  async readFile(path) {
    let entry = this.cache.get(path);
    if (!entry) {
      entry = await this.store.get(path);
      if (!entry) throw new Error('File not found');
      this.cache.set(path, entry);
    }
    if (entry.type !== 'file') throw new Error('Not a file');
    const data = this.encryptor ? this.encryptor.decrypt(entry.data) : JSON.parse(entry.data);
    return data;
  }

  /**
   * Delete a file.
   * @param {string} path
   * @returns {Promise<void>}
   */
  async deleteFile(path) {
    const entry = await this.store.get(path);
    if (!entry) throw new Error('File not found');
    if (entry.type !== 'file') throw new Error('Not a file');
    this.cache.delete(path);
    await this.store.delete(path);
  }

  /**
   * List files and directories in a directory.
   * @param {string} dir
   * @returns {Promise<string[]>}
   */
  async readdir(dir) {
    const all = await this.store.list();
    const prefix = dir.endsWith('/') ? dir : dir + '/';
    const names = new Set();
    for (const e of all) {
      if (e.path.startsWith(prefix) && e.path !== dir) {
        const rest = e.path.slice(prefix.length);
        const name = rest.split('/')[0];
        if (name) names.add(name);
      }
    }
    return Array.from(names);
  }

  /**
   * Get file or directory metadata.
   * @param {string} path
   * @returns {Promise<{ path: string, type: 'file'|'dir', mtime: number }>}
   */
  async stat(path) {
    const entry = this.cache.get(path) || await this.store.get(path);
    if (!entry) throw new Error('Path not found');
    return { path: entry.path, type: entry.type, mtime: entry.mtime };
  }
}
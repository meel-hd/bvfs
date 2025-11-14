/**
 * Simple in-memory LRU cache for BVFS.
 */
export class Cache {
  /**
   * @param {number} [maxSize=100]
   */
  constructor(maxSize = 100) {
    this.store = new Map();
    this.maxSize = maxSize;
  }

  /**
   * @param {string} key
   * @returns {any | undefined}
   */
  get(key) {
    const val = this.store.get(key);
    if (val) {
      this.store.delete(key);
      this.store.set(key, val);
    }
    return val;
  }

  /**
   * @param {string} key
   * @param {any} val
   */
  set(key, val) {
    if (this.store.size >= this.maxSize) {
      this.store.delete(this.store.keys().next().value);
    }
    this.store.set(key, val);
  }

  /**
   * @param {string} key
   */
  delete(key) {
    this.store.delete(key);
  }
}
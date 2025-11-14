/**
 * Simple optional encryption utility for BVFS.
 * Can be replaced by a user-supplied implementation.
 */
export class SimpleCrypto {
  /**
   * @param {string} [secret='default-key']
   */
  constructor(secret = 'default-key') {
    this.secret = secret;
  }

  /**
   * @param {string | object} data
   * @returns {string}
   */
  encrypt(data) {
    if (typeof data !== 'string') data = JSON.stringify(data);
    return btoa([...data].map((ch, i) =>
      String.fromCharCode(ch.charCodeAt(0) ^ this.secret.charCodeAt(i % this.secret.length))
    ).join(''));
  }

  /**
   * @param {string} encoded
   * @returns {string | object}
   */
  decrypt(encoded) {
    const data = atob(encoded);
    const decoded = [...data].map((ch, i) =>
      String.fromCharCode(ch.charCodeAt(0) ^ this.secret.charCodeAt(i % this.secret.length))
    ).join('');
    try { return JSON.parse(decoded); } catch { return decoded; }
  }
}
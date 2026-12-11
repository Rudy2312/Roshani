/**
 * Roshani Technologies – Storage Adapter with TTL and Versioning
 * Persistent storage adapter with time-to-live and cache-busting support
 */

(function (RT) {
  "use strict";

  const DEFAULT_TTL = Infinity; // No expiration by default
  const VERSION = 1;

  /**
   * RT.StorageAdapter - Persistent storage with TTL and versioning
   * @constructor
   * @param {Object} options - Configuration options
   * @param {string} options.namespace - Storage namespace/prefix (default: 'rt_store_')
   * @param {number} options.version - Cache version for busting (default: 1)
   */
  RT.StorageAdapter = function (options) {
    options = options || {};
    this.namespace = options.namespace || 'rt_store_';
    this.version = options.version || VERSION;
  };

  /**
   * Generate a versioned storage key
   * @private
   * @param {string} key - The original key
   * @returns {string} The versioned key with namespace
   */
  RT.StorageAdapter.prototype._getKey = function (key) {
    return this.namespace + 'v' + this.version + '_' + key;
  };

  /**
   * Save a value with optional TTL
   * @param {string} key - The key to store
   * @param {*} value - The value to store (will be JSON stringified)
   * @param {number} ttl - Time-to-live in milliseconds (optional, default: Infinity)
   */
  RT.StorageAdapter.prototype.save = function (key, value, ttl) {
    try {
      const storage = typeof localStorage !== 'undefined' ? localStorage : (typeof window !== 'undefined' && window.localStorage) || null;
      if (!storage) {
        console.warn('StorageAdapter.save failed: localStorage not available');
        return;
      }

      const storageKey = this._getKey(key);
      const expiresAt = ttl === undefined ? DEFAULT_TTL : Date.now() + ttl;
      
      const data = {
        value: value,
        // Store Infinity as a special string to preserve it in JSON
        expiresAt: expiresAt === Infinity ? '__INFINITY__' : expiresAt,
        savedAt: Date.now(),
        version: this.version
      };

      storage.setItem(storageKey, JSON.stringify(data));
    } catch (err) {
      // Silently fail on quota exceeded or private mode
      console.warn('StorageAdapter.save failed:', err.message);
    }
  };

  /**
   * Load a value and check for expiration
   * @param {string} key - The key to retrieve
   * @returns {*} The stored value, or undefined if not found or expired
   */
  RT.StorageAdapter.prototype.load = function (key) {
    try {
      const storage = typeof localStorage !== 'undefined' ? localStorage : (typeof window !== 'undefined' && window.localStorage) || null;
      if (!storage) return undefined;

      const storageKey = this._getKey(key);
      const item = storage.getItem(storageKey);

      if (!item) return undefined;

      const data = JSON.parse(item);

      // Restore Infinity from special marker
      const expiresAt = data.expiresAt === '__INFINITY__' ? Infinity : data.expiresAt;

      // Check if expired
      if (expiresAt !== Infinity && Date.now() >= expiresAt) {
        storage.removeItem(storageKey);
        return undefined;
      }

      return data.value;
    } catch (err) {
      // Return undefined on parse error
      return undefined;
    }
  };

  /**
   * Delete a stored value
   * @param {string} key - The key to delete
   */
  RT.StorageAdapter.prototype.delete = function (key) {
    try {
      const storage = typeof localStorage !== 'undefined' ? localStorage : (typeof window !== 'undefined' && window.localStorage) || null;
      if (!storage) return;

      const storageKey = this._getKey(key);
      storage.removeItem(storageKey);
    } catch (err) {
      // Silently fail
      console.warn('StorageAdapter.delete failed:', err.message);
    }
  };

  /**
   * Delete all expired entries in storage
   * Scans through all versioned keys and removes expired entries
   */
  RT.StorageAdapter.prototype.deleteExpired = function () {
    try {
      const storage = typeof localStorage !== 'undefined' ? localStorage : (typeof window !== 'undefined' && window.localStorage) || null;
      if (!storage) return 0;

      const keysToDelete = [];
      const prefix = this.namespace + 'v' + this.version + '_';

      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        
        if (key && key.startsWith(prefix)) {
          const item = storage.getItem(key);
          try {
            const data = JSON.parse(item);
            const expiresAt = data.expiresAt === '__INFINITY__' ? Infinity : data.expiresAt;
            if (expiresAt !== Infinity && Date.now() >= expiresAt) {
              keysToDelete.push(key);
            }
          } catch {
            // Skip invalid entries
          }
        }
      }

      keysToDelete.forEach(key => storage.removeItem(key));
      return keysToDelete.length;
    } catch (err) {
      console.warn('StorageAdapter.deleteExpired failed:', err.message);
      return 0;
    }
  };

})(window.RT);

/**
 * Roshani Technologies – Data Store Interface
 * In-memory data storage with basic CRUD operations
 */

(function (RT) {
  "use strict";

  /**
   * RT.DataStore - In-memory data store with key-value storage
   * @constructor
   */
  RT.DataStore = function () {
    this._storage = {};
  };

  /**
   * Get a value by key
   * @param {string} key - The key to retrieve
   * @returns {*} The stored value, or undefined if not found
   */
  RT.DataStore.prototype.get = function (key) {
    return this._storage[key];
  };

  /**
   * Set a value for a key
   * @param {string} key - The key to store
   * @param {*} value - The value to store
   */
  RT.DataStore.prototype.set = function (key, value) {
    this._storage[key] = value;
  };

  /**
   * Get all stored key-value pairs
   * @returns {Object} A copy of all stored data
   */
  RT.DataStore.prototype.getAll = function () {
    return Object.assign({}, this._storage);
  };

  /**
   * Clear all stored data
   */
  RT.DataStore.prototype.clear = function () {
    this._storage = {};
  };

  /**
   * Check if a key exists
   * @param {string} key - The key to check
   * @returns {boolean} True if the key exists, false otherwise
   */
  RT.DataStore.prototype.exists = function (key) {
    return key in this._storage;
  };

  /**
   * Get all stored keys
   * @returns {string[]} Array of all keys currently in storage
   */
  RT.DataStore.prototype.getKeys = function () {
    return Object.keys(this._storage);
  };

})(window.RT);

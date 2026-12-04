/**
 * Roshani Technologies – State Manager
 * Manages user preferences, scroll position, and form drafts
 */

(function (RT) {
  "use strict";

  /**
   * RT.StateManager - Manages application state persistence
   * @constructor
   * @param {Object} options - Configuration options
   * @param {RT.StorageAdapter} options.adapter - Storage adapter instance (optional)
   */
  RT.StateManager = function (options) {
    options = options || {};
    
    // Use provided adapter or create a new one
    this.adapter = options.adapter || new RT.StorageAdapter({ namespace: 'rt_state_' });
    
    // Preference store keys
    this._preferencesKey = 'preferences';
    this._scrollPosKey = 'scrollpos';
    this._draftKey = 'drafts';
    
    // In-memory cache for performance
    this._preferencesCache = null;
    this._scrollPosCache = null;
    this._draftsCache = null;
  };

  /**
   * Get a user preference
   * @param {string} name - The preference name
   * @param {*} defaultValue - Default value if not found (optional)
   * @returns {*} The preference value or default
   */
  RT.StateManager.prototype.getPreference = function (name, defaultValue) {
    if (!this._preferencesCache) {
      this._preferencesCache = this.adapter.load(this._preferencesKey) || {};
    }

    return name in this._preferencesCache ? this._preferencesCache[name] : defaultValue;
  };

  /**
   * Set a user preference
   * @param {string} name - The preference name
   * @param {*} value - The preference value
   */
  RT.StateManager.prototype.setPreference = function (name, value) {
    if (!this._preferencesCache) {
      this._preferencesCache = this.adapter.load(this._preferencesKey) || {};
    }

    this._preferencesCache[name] = value;
    this.adapter.save(this._preferencesKey, this._preferencesCache);
  };

  /**
   * Get scroll position for a URL
   * @param {string} url - The URL to retrieve scroll position for
   * @returns {number} The scroll position (top offset), or 0 if not found
   */
  RT.StateManager.prototype.getScrollPos = function (url) {
    if (!this._scrollPosCache) {
      this._scrollPosCache = this.adapter.load(this._scrollPosKey) || {};
    }

    return this._scrollPosCache[url] || 0;
  };

  /**
   * Set scroll position for a URL
   * @param {string} url - The URL to store scroll position for
   * @param {number} pos - The scroll position (top offset)
   */
  RT.StateManager.prototype.setScrollPos = function (url, pos) {
    if (!this._scrollPosCache) {
      this._scrollPosCache = this.adapter.load(this._scrollPosKey) || {};
    }

    this._scrollPosCache[url] = pos;
    this.adapter.save(this._scrollPosKey, this._scrollPosCache);
  };

  /**
   * Get a form draft
   * @param {string} formId - The form identifier
   * @returns {Object} The draft data, or undefined if not found
   */
  RT.StateManager.prototype.getDraft = function (formId) {
    if (!this._draftsCache) {
      this._draftsCache = this.adapter.load(this._draftKey) || {};
    }

    return this._draftsCache[formId];
  };

  /**
   * Save a form draft
   * @param {string} formId - The form identifier
   * @param {Object} data - The form data to save as draft
   */
  RT.StateManager.prototype.saveDraft = function (formId, data) {
    if (!this._draftsCache) {
      this._draftsCache = this.adapter.load(this._draftKey) || {};
    }

    this._draftsCache[formId] = data;
    this.adapter.save(this._draftKey, this._draftsCache);
  };

  /**
   * Clear a form draft
   * @param {string} formId - The form identifier
   */
  RT.StateManager.prototype.clearDraft = function (formId) {
    if (!this._draftsCache) {
      this._draftsCache = this.adapter.load(this._draftKey) || {};
    }

    delete this._draftsCache[formId];
    this.adapter.save(this._draftKey, this._draftsCache);
  };

  /**
   * Clear all state
   */
  RT.StateManager.prototype.clear = function () {
    this.adapter.delete(this._preferencesKey);
    this.adapter.delete(this._scrollPosKey);
    this.adapter.delete(this._draftKey);
    this._preferencesCache = null;
    this._scrollPosCache = null;
    this._draftsCache = null;
  };

})(window.RT);

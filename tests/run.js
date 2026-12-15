/**
 * Node.js test runner for foundation layer tests
 */

// Set up global environment
global.RT = {};

// Set up localStorage BEFORE loading any code that uses it
global.localStorage = {
  _storage: {},
  getItem: function (key) {
    if (key in this._storage) {
      return this._storage[key];
    }
    return null;
  },
  setItem: function (key, value) {
    // Ensure we handle JSON properly
    this._storage[key] = value;
  },
  removeItem: function (key) {
    delete this._storage[key];
  },
  clear: function () {
    this._storage = {};
  },
  key: function (index) {
    return Object.keys(this._storage)[index] || null;
  },
  get length() {
    return Object.keys(this._storage).length;
  }
};

// Make it available as window.localStorage
global.window = global;

global.document = {
  createElement: function (tag) {
    return { tagName: tag, innerHTML: '', textContent: '', attributes: {} };
  },
  querySelector: function () { return null; },
  querySelectorAll: function () { return []; }
};

// Load implementations in order
console.log('Loading foundation layer...\n');

(async function main() {
  try {
    require('./setup.js');
    console.log('✓ Test framework loaded\n');

    require('../js/lib/datastore.js');
    console.log('✓ DataStore loaded');

    require('../js/lib/storage-adapter.js');
    console.log('✓ StorageAdapter loaded');

    require('../js/lib/state-manager.js');
    console.log('✓ StateManager loaded\n');

    require('./foundation.test.js');
    console.log('✓ Foundation unit tests queued\n');

    await global.printTestSummary();
    const results = global.getTestResults();
    if (results.failed > 0) {
      throw new Error(`${results.failed} foundation test assertion(s) failed`);
    }

    // Verify interfaces exist
    if (!global.RT.DataStore) throw new Error('RT.DataStore not found');
    if (!global.RT.StorageAdapter) throw new Error('RT.StorageAdapter not found');
    if (!global.RT.StateManager) throw new Error('RT.StateManager not found');

    console.log('✓ All interfaces defined\n');

    // Quick sanity checks
    console.log('Running sanity checks...\n');

    // Test DataStore
    const store = new RT.DataStore();
    store.set('test', 'value');
    if (store.get('test') !== 'value') throw new Error('DataStore.get failed');
    if (!store.exists('test')) throw new Error('DataStore.exists failed');
    store.clear();
    if (store.get('test') !== undefined) throw new Error('DataStore.clear failed');
    console.log('✓ DataStore interface verified');

    // Test StorageAdapter
    const adapter = new RT.StorageAdapter({ namespace: 'test_' });
    adapter.save('key1', 'value1');
    const loaded = adapter.load('key1');
    if (loaded !== 'value1') throw new Error('StorageAdapter.save/load failed');
    adapter.delete('key1');
    if (adapter.load('key1') !== undefined) throw new Error('StorageAdapter.delete failed');
    console.log('✓ StorageAdapter interface verified');

    // Test StateManager
    const manager = new RT.StateManager();
    manager.setPreference('theme', 'dark');
    if (manager.getPreference('theme') !== 'dark') throw new Error('StateManager.preference failed');
    manager.setScrollPos('/page', 100);
    if (manager.getScrollPos('/page') !== 100) throw new Error('StateManager.scrollPos failed');
    manager.saveDraft('form', { data: 'test' });
    if (!manager.getDraft('form')) throw new Error('StateManager.draft failed');
    console.log('✓ StateManager interface verified');

    console.log('\n✅ All foundation layer components verified successfully!\n');

  } catch (err) {
    console.error('\n❌ Error:', err.message);
    console.error(err.stack);
    process.exit(1);
  }
})();

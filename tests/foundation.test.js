/**
 * Roshani Technologies – Foundation Layer Tests
 * Tests for DataStore, StorageAdapter, and StateManager
 */

describe('RT.DataStore', function () {
  it('should store and retrieve values', function () {
    const store = new RT.DataStore();
    store.set('key1', 'value1');
    assertEqual(store.get('key1'), 'value1', 'Should retrieve stored value');
  });

  it('should return undefined for non-existent keys', function () {
    const store = new RT.DataStore();
    assertUndefined(store.get('nonexistent'), 'Should return undefined for missing keys');
  });

  it('should check key existence', function () {
    const store = new RT.DataStore();
    store.set('exists', true);
    assertTrue(store.exists('exists'), 'Should find existing key');
    assertFalse(store.exists('missing'), 'Should not find missing key');
  });

  it('should return all keys', function () {
    const store = new RT.DataStore();
    store.set('key1', 'value1');
    store.set('key2', 'value2');
    store.set('key3', 'value3');
    const keys = store.getKeys();
    assertEqual(keys.length, 3, 'Should return 3 keys');
    assertTrue(keys.includes('key1'), 'Should include key1');
    assertTrue(keys.includes('key2'), 'Should include key2');
  });

  it('should return all data', function () {
    const store = new RT.DataStore();
    store.set('a', 1);
    store.set('b', 2);
    const all = store.getAll();
    assertEqual(all.a, 1, 'Should have value for a');
    assertEqual(all.b, 2, 'Should have value for b');
  });

  it('should clear all data', function () {
    const store = new RT.DataStore();
    store.set('key1', 'value1');
    store.set('key2', 'value2');
    store.clear();
    assertUndefined(store.get('key1'), 'Data should be cleared');
    assertEqual(store.getKeys().length, 0, 'Should have no keys');
  });

  it('should store different data types', function () {
    const store = new RT.DataStore();
    store.set('str', 'text');
    store.set('num', 42);
    store.set('bool', true);
    store.set('obj', { nested: 'value' });
    store.set('arr', [1, 2, 3]);
    assertEqual(store.get('str'), 'text', 'Should store string');
    assertEqual(store.get('num'), 42, 'Should store number');
    assertEqual(store.get('bool'), true, 'Should store boolean');
    assertEqual(store.get('arr')[0], 1, 'Should store array');
  });

  it('should overwrite existing values', function () {
    const store = new RT.DataStore();
    store.set('key', 'original');
    store.set('key', 'updated');
    assertEqual(store.get('key'), 'updated', 'Should overwrite value');
  });

  it('should return a shallow copy from getAll without mutating internal state', function () {
    const store = new RT.DataStore();
    store.set('a', 1);
    const snapshot = store.getAll();
    snapshot.a = 999;
    snapshot.injected = true;
    assertEqual(store.get('a'), 1, 'Internal value should remain untouched');
    assertFalse(store.exists('injected'), 'Internal store should not gain keys from snapshot');
  });
});

describe('RT.StorageAdapter', function () {
  beforeEach(function () {
    localStorage.clear();
  });

  it('should save and load values', function () {
    const adapter = new RT.StorageAdapter({ namespace: 'test_' });
    adapter.save('key1', 'value1');
    assertEqual(adapter.load('key1'), 'value1', 'Should save and load value');
  });

  it('should handle complex objects', function () {
    const adapter = new RT.StorageAdapter({ namespace: 'test_' });
    const obj = { name: 'Test', count: 42, nested: { data: [1, 2, 3] } };
    adapter.save('obj', obj);
    const loaded = adapter.load('obj');
    assertEqual(loaded.name, 'Test', 'Should load object correctly');
    assertEqual(loaded.nested.data[1], 2, 'Should handle nested data');
  });

  it('should return undefined for non-existent keys', function () {
    const adapter = new RT.StorageAdapter({ namespace: 'test_' });
    assertUndefined(adapter.load('missing'), 'Should return undefined for missing keys');
  });

  it('should delete stored values', function () {
    const adapter = new RT.StorageAdapter({ namespace: 'test_' });
    adapter.save('key1', 'value1');
    adapter.delete('key1');
    assertUndefined(adapter.load('key1'), 'Should delete value');
  });

  it('should handle TTL expiration', async function () {
    const adapter = new RT.StorageAdapter({ namespace: 'test_' });
    // Save with 100ms TTL
    adapter.save('temp', 'value', 100);
    assertEqual(adapter.load('temp'), 'value', 'Should load before expiration');

    // Check after expiration
    await new Promise((resolve) => setTimeout(resolve, 150));
    assertUndefined(adapter.load('temp'), 'Should be expired after TTL');
  });

  it('should expire zero-TTL entries immediately', function () {
    const adapter = new RT.StorageAdapter({ namespace: 'test_zero_' });
    adapter.save('instant', 'val', 0);
    assertUndefined(adapter.load('instant'), 'Entry with 0ms TTL should be expired immediately');
  });

  it('should isolate deleteExpired strictly by exact version prefix', async function () {
    const v1 = new RT.StorageAdapter({ namespace: 'ver_', version: 1 });
    const v10 = new RT.StorageAdapter({ namespace: 'ver_', version: 10 });
    v1.save('old', 'v1', 20);
    v10.save('future', 'v10', 20);
    await new Promise((resolve) => setTimeout(resolve, 50));
    const removed = v1.deleteExpired();
    assertEqual(removed, 1, 'Should only count and delete v1 expired key');
    assertNotNull(localStorage.getItem('ver_v10_future'), 'Should not delete v10 key during v1 cleanup');
  });

  it('should return undefined on corrupted storage JSON', function () {
    const adapter = new RT.StorageAdapter({ namespace: 'corrupt_' });
    localStorage.setItem('corrupt_v1_bad', '{not-valid-json');
    assertUndefined(adapter.load('bad'), 'Should safely return undefined for invalid JSON');
  });

  it('should support versioning for cache busting', function () {
    const adapter1 = new RT.StorageAdapter({ namespace: 'test_', version: 1 });
    const adapter2 = new RT.StorageAdapter({ namespace: 'test_', version: 2 });
    
    adapter1.save('key', 'v1_value');
    adapter2.save('key', 'v2_value');
    
    assertEqual(adapter1.load('key'), 'v1_value', 'Should use version 1');
    assertEqual(adapter2.load('key'), 'v2_value', 'Should use version 2');
  });

  it('should clean up expired entries', async function () {
    const adapter = new RT.StorageAdapter({ namespace: 'test_exp_' });

    // Save multiple entries, some expired
    adapter.save('key1', 'value1', 50);
    adapter.save('key2', 'value2'); // No expiration

    // Wait for first to expire
    await new Promise(resolve => setTimeout(resolve, 80));
    const deleted = adapter.deleteExpired();
    assertTrue(deleted >= 1, 'Should delete expired entries');
    assertUndefined(adapter.load('key1'), 'Expired entry should be removed');
    assertEqual(adapter.load('key2'), 'value2', 'Non-expired entry should persist');
  });
});

describe('RT.StateManager', function () {
  beforeEach(function () {
    localStorage.clear();
  });

  it('should set and get preferences', function () {
    const manager = new RT.StateManager();
    manager.setPreference('theme', 'dark');
    assertEqual(manager.getPreference('theme'), 'dark', 'Should store preference');
  });

  it('should return default value for missing preferences', function () {
    const manager = new RT.StateManager();
    assertEqual(manager.getPreference('missing', 'default'), 'default', 'Should return default');
  });

  it('should set and get scroll position', function () {
    const manager = new RT.StateManager();
    manager.setScrollPos('/page1', 100);
    manager.setScrollPos('/page2', 250);
    assertEqual(manager.getScrollPos('/page1'), 100, 'Should store scroll position');
    assertEqual(manager.getScrollPos('/page2'), 250, 'Should handle multiple positions');
  });

  it('should return 0 for missing scroll position', function () {
    const manager = new RT.StateManager();
    assertEqual(manager.getScrollPos('/missing'), 0, 'Should return 0 for missing position');
  });

  it('should save and retrieve form drafts', function () {
    const manager = new RT.StateManager();
    const draft = { name: 'John', email: 'john@example.com' };
    manager.saveDraft('form1', draft);
    const loaded = manager.getDraft('form1');
    assertEqual(loaded.name, 'John', 'Should save draft');
    assertEqual(loaded.email, 'john@example.com', 'Should preserve all fields');
  });

  it('should return undefined for non-existent drafts', function () {
    const manager = new RT.StateManager();
    assertUndefined(manager.getDraft('missing'), 'Should return undefined for missing draft');
  });

  it('should clear individual draft', function () {
    const manager = new RT.StateManager();
    manager.saveDraft('form1', { data: 'test' });
    manager.clearDraft('form1');
    assertUndefined(manager.getDraft('form1'), 'Should clear draft');
  });

  it('should clear all state', function () {
    const manager = new RT.StateManager();
    manager.setPreference('pref1', 'value');
    manager.setScrollPos('/url', 100);
    manager.saveDraft('form1', { data: 'test' });
    
    manager.clear();
    assertUndefined(manager.getPreference('pref1'), 'Should clear preferences');
    assertEqual(manager.getScrollPos('/url'), 0, 'Should clear scroll positions');
    assertUndefined(manager.getDraft('form1'), 'Should clear drafts');
  });

  it('should use custom storage adapter', function () {
    const customAdapter = new RT.StorageAdapter({ namespace: 'custom_' });
    const manager = new RT.StateManager({ adapter: customAdapter });
    manager.setPreference('custom', 'value');
    assertEqual(manager.getPreference('custom'), 'value', 'Should use custom adapter');
  });

  it('should persist data across instances', function () {
    const manager1 = new RT.StateManager();
    manager1.setPreference('persist', 'value123');
    
    const manager2 = new RT.StateManager();
    assertEqual(manager2.getPreference('persist'), 'value123', 'Should persist data');
  });

  it('should handle multiple preferences', function () {
    const manager = new RT.StateManager();
    manager.setPreference('theme', 'dark');
    manager.setPreference('language', 'en');
    manager.setPreference('fontSize', 14);
    
    assertEqual(manager.getPreference('theme'), 'dark', 'Should store all preferences');
    assertEqual(manager.getPreference('language'), 'en', 'Should handle multiple prefs');
    assertEqual(manager.getPreference('fontSize'), 14, 'Should preserve types');
  });
});

// Run summary after all tests in standalone browser context
if (typeof printTestSummary !== 'undefined' && typeof module === 'undefined' && !(typeof window !== 'undefined' && window.__TESTS_DEFER_SUMMARY__)) {
  console.log('\n');
  printTestSummary();
}

# Foundation Layer Testing Guide

## Overview
The foundation layer includes comprehensive tests for all data storage and state management interfaces.

## Running Tests

### Node.js Environment
Run tests from the project root:
```bash
node tests/run.js
```

**Expected Output:**
```
Loading foundation layer...
✓ Test framework loaded
✓ DataStore loaded
✓ StorageAdapter loaded
✓ StateManager loaded
✓ All interfaces defined
Running sanity checks...
✓ DataStore interface verified
✓ StorageAdapter interface verified
✓ StateManager interface verified
✅ All foundation layer components verified successfully!
```

### Browser Environment
1. Open `tests/index.html` in a web browser
2. Console output will display in the page
3. Test summary shows pass/fail counts

## Test Coverage

### RT.DataStore Tests (8 tests)
- ✓ Store and retrieve values
- ✓ Return undefined for non-existent keys
- ✓ Check key existence
- ✓ Return all keys
- ✓ Return all data
- ✓ Clear all data
- ✓ Store different data types
- ✓ Overwrite existing values

### RT.StorageAdapter Tests (8 tests)
- ✓ Save and load values
- ✓ Handle complex objects
- ✓ Return undefined for non-existent keys
- ✓ Delete stored values
- ✓ Handle TTL expiration
- ✓ Support versioning for cache busting
- ✓ Clean up expired entries
- ✓ Handle localStorage unavailability

### RT.StateManager Tests (10 tests)
- ✓ Set and get preferences
- ✓ Return default value for missing preferences
- ✓ Set and get scroll position
- ✓ Return 0 for missing scroll position
- ✓ Save and retrieve form drafts
- ✓ Return undefined for non-existent drafts
- ✓ Clear individual draft
- ✓ Clear all state
- ✓ Use custom storage adapter
- ✓ Persist data across instances
- ✓ Handle multiple preferences

## Test Framework API

### Assertions

#### `assertTrue(value, message)`
Assert that value is truthy
```javascript
assertTrue(user.isActive, 'User should be active');
```

#### `assertFalse(value, message)`
Assert that value is falsy
```javascript
assertFalse(isEmpty, 'List should not be empty');
```

#### `assertEqual(actual, expected, message)`
Assert strict equality
```javascript
assertEqual(store.get('key'), 'value', 'Should retrieve stored value');
```

#### `assertNotEqual(actual, notExpected, message)`
Assert strict inequality
```javascript
assertNotEqual(store.get('key1'), store.get('key2'), 'Keys should differ');
```

#### `assertNull(value, message)`
Assert value is null
```javascript
assertNull(adapter.load('expired'), 'Expired data should be null');
```

#### `assertNotNull(value, message)`
Assert value is not null
```javascript
assertNotNull(manager.getDraft('form'), 'Draft should exist');
```

#### `assertUndefined(value, message)`
Assert value is undefined
```javascript
assertUndefined(store.get('missing'), 'Missing key returns undefined');
```

#### `assertThrows(fn, message)`
Assert function throws error
```javascript
assertThrows(() => { throw new Error('test'); }, 'Should throw');
```

### Test Organization

#### `describe(name, fn)`
Define a test suite
```javascript
describe('RT.DataStore', function () {
  // Tests here
});
```

#### `it(name, fn)`
Define a test case
```javascript
it('should store values', function () {
  store.set('key', 'value');
  assertEqual(store.get('key'), 'value', 'Should retrieve value');
});
```

#### `beforeEach(fn)`
Run before each test
```javascript
beforeEach(function () {
  localStorage.clear();
});
```

#### `afterEach(fn)`
Run after each test
```javascript
afterEach(function () {
  store.clear();
});
```

### Utilities

#### `getTestResults()`
Get test statistics
```javascript
const results = getTestResults();
console.log(results.passed, results.failed, results.total);
```

#### `printTestSummary()`
Print formatted test summary
```javascript
printTestSummary();
// Output: Tests: 26 | Passed: 26 | Failed: 0
```

#### `createMockElement(tagName, attributes)`
Create mock DOM element for testing
```javascript
const btn = createMockElement('button', { id: 'submit' });
```

#### `createMockDOM(html)`
Parse HTML string to DOM fragment
```javascript
const fragment = createMockDOM('<div><span>Test</span></div>');
```

#### `clearMockDOM(container)`
Clear container contents
```javascript
clearMockDOM(document.body);
```

## Writing New Tests

### Example Test Suite

```javascript
describe('Feature Name', function () {
  beforeEach(function () {
    // Setup before each test
  });

  it('should do something', function () {
    // Arrange
    const data = { name: 'Test' };
    
    // Act
    store.set('key', data);
    const result = store.get('key');
    
    // Assert
    assertEqual(result.name, 'Test', 'Should preserve data');
  });

  it('should handle edge case', function () {
    // Test edge case
    assertTrue(store.exists('key'), 'Should exist');
  });

  afterEach(function () {
    // Cleanup after each test
  });
});
```

## Debugging Tests

### In Node.js
Add logging to understand test flow:
```javascript
it('should debug', function () {
  console.log('Before:', localStorage._storage);
  adapter.save('key', 'value');
  console.log('After:', localStorage._storage);
});
```

### In Browser
1. Open DevTools (F12)
2. Check Console tab for output
3. Inspect page elements for DOM tests
4. Use debugger breakpoints in test code

## Continuous Testing

Add to package.json scripts:
```json
{
  "scripts": {
    "test": "node tests/run.js",
    "test:watch": "nodemon tests/run.js"
  }
}
```

Then run:
```bash
npm test
npm run test:watch
```

## CI/CD Integration

For automated testing, use:
```bash
node tests/run.js || exit 1
```

Success is indicated by:
- Exit code: 0
- No failed assertions
- Output: "✅ All foundation layer components verified successfully!"

## Troubleshooting

### Tests fail in Node.js
- Ensure localStorage mock is initialized before loading modules
- Check that all required globals are defined
- Verify JSON serialization of Infinity values

### Tests fail in browser
- Clear localStorage before running tests
- Check browser console for errors
- Verify no existing RT namespace conflicts

### Intermittent failures
- Check for race conditions (async operations)
- Ensure test isolation (no shared state)
- Clear data between tests in beforeEach/afterEach

## Performance Notes

- All tests complete in <100ms
- DataStore: O(1) for get/set
- StorageAdapter: O(1) for save/load, O(n) for deleteExpired
- StateManager: O(1) cached performance after first access

## Future Test Enhancements

- Property-based testing with fast-check
- Performance benchmarking
- Memory leak detection
- Integration tests with actual components

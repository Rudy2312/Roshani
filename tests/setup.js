/**
 * Roshani Technologies – Test Framework Setup
 * Basic test helpers and assertion functions for vanilla JavaScript testing
 */

(function (global) {
  "use strict";

  // Simple test suite runner
  global.RT = global.RT || {};

  const Tests = {
    total: 0,
    passed: 0,
    failed: 0,
    failures: [],
    currentSuite: null,
  };

  function failAssertion(error) {
    Tests.failed++;
    Tests.failures.push(`${Tests.currentSuite}: ${error}`);
    const errObj = new Error(error);
    errObj.__recorded = true;
    throw errObj;
  }

  /**
   * Assert that a value is truthy
   * @param {*} value - The value to assert
   * @param {string} message - Assertion message
   * @throws {Error} If assertion fails
   */
  global.assertTrue = function (value, message) {
    Tests.total++;
    if (!value) {
      failAssertion(`Assertion failed: ${message}`);
    } else {
      Tests.passed++;
    }
  };

  /**
   * Assert that a value is falsy
   * @param {*} value - The value to assert
   * @param {string} message - Assertion message
   * @throws {Error} If assertion fails
   */
  global.assertFalse = function (value, message) {
    Tests.total++;
    if (value) {
      failAssertion(`Assertion failed: ${message}`);
    } else {
      Tests.passed++;
    }
  };

  /**
   * Assert equality (strict)
   * @param {*} actual - Actual value
   * @param {*} expected - Expected value
   * @param {string} message - Assertion message
   * @throws {Error} If assertion fails
   */
  global.assertEqual = function (actual, expected, message) {
    Tests.total++;
    if (actual !== expected) {
      failAssertion(`Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}: ${message}`);
    } else {
      Tests.passed++;
    }
  };

  /**
   * Assert that two values are not equal (strict)
   * @param {*} actual - Actual value
   * @param {*} notExpected - Value that should not equal actual
   * @param {string} message - Assertion message
   * @throws {Error} If assertion fails
   */
  global.assertNotEqual = function (actual, notExpected, message) {
    Tests.total++;
    if (actual === notExpected) {
      failAssertion(`Expected not equal to ${JSON.stringify(notExpected)}: ${message}`);
    } else {
      Tests.passed++;
    }
  };

  /**
   * Assert that a value is null
   * @param {*} value - The value to assert
   * @param {string} message - Assertion message
   * @throws {Error} If assertion fails
   */
  global.assertNull = function (value, message) {
    Tests.total++;
    if (value !== null) {
      failAssertion(`Expected null, got ${JSON.stringify(value)}: ${message}`);
    } else {
      Tests.passed++;
    }
  };

  /**
   * Assert that a value is not null
   * @param {*} value - The value to assert
   * @param {string} message - Assertion message
   * @throws {Error} If assertion fails
   */
  global.assertNotNull = function (value, message) {
    Tests.total++;
    if (value === null) {
      failAssertion(`Expected not null: ${message}`);
    } else {
      Tests.passed++;
    }
  };

  /**
   * Assert that a value is undefined
   * @param {*} value - The value to assert
   * @param {string} message - Assertion message
   * @throws {Error} If assertion fails
   */
  global.assertUndefined = function (value, message) {
    Tests.total++;
    if (value !== undefined) {
      failAssertion(`Expected undefined, got ${JSON.stringify(value)}: ${message}`);
    } else {
      Tests.passed++;
    }
  };

  /**
   * Assert that a function throws an error
   * @param {Function} fn - The function to call
   * @param {string} message - Assertion message
   * @throws {Error} If function does not throw
   */
  global.assertThrows = function (fn, message) {
    Tests.total++;
    let threw = false;
    try {
      fn();
    } catch {
      threw = true;
    }
    if (!threw) {
      failAssertion(`Expected function to throw: ${message}`);
    } else {
      Tests.passed++;
    }
  };

  /**
   * Define a test suite
   * @param {string} suiteName - Name of the test suite
   * @param {Function} suiteFunction - Function containing test cases
   */
  let testQueue = Promise.resolve();
  let activeSuite = { name: null, beforeEach: null, afterEach: null };

  /**
   * Define a test suite
   * @param {string} suiteName - Name of the test suite
   * @param {Function} suiteFunction - Function containing test cases
   */
  global.describe = function (suiteName, suiteFunction) {
    const prevSuite = activeSuite;
    const suite = { name: suiteName, beforeEach: null, afterEach: null };
    activeSuite = suite;
    testQueue = testQueue.then(() => {
      Tests.currentSuite = suite.name;
      console.log(`\n📋 ${suite.name}`);
    });
    let res;
    try {
      res = suiteFunction();
    } finally {
      activeSuite = prevSuite;
    }
    if (res && typeof res.then === "function") {
      testQueue = testQueue.then(() => res);
    }
    return testQueue;
  };

  /**
   * Define a single test case
   * @param {string} testName - Name of the test
   * @param {Function} testFunction - Test implementation
   */
  global.it = function (testName, testFunction) {
    const suite = activeSuite;
    testQueue = testQueue.then(async () => {
      Tests.currentSuite = suite.name;
      try {
        if (suite.beforeEach) await suite.beforeEach();
        await testFunction();
        console.log(`  ✓ ${testName}`);
      } catch (err) {
        if (!err || !err.__recorded) {
          Tests.total++;
          Tests.failed++;
          Tests.failures.push(`${suite.name}: ${err && err.message ? err.message : String(err)}`);
        }
        console.error(`  ✗ ${testName}`);
        console.error(`    Error: ${err && err.message ? err.message : String(err)}`);
      } finally {
        if (suite.afterEach) {
          try { await suite.afterEach(); } catch {}
        }
      }
    });
    return testQueue;
  };

  /**
   * Setup function that runs before each test
   * @param {Function} setupFunction - Setup implementation
   */
  global.beforeEach = function (setupFunction) {
    activeSuite.beforeEach = setupFunction;
  };

  /**
   * Teardown function that runs after each test
   * @param {Function} teardownFunction - Teardown implementation
   */
  global.afterEach = function (teardownFunction) {
    activeSuite.afterEach = teardownFunction;
  };

  /**
   * Get test results
   * @returns {Object} Test statistics
   */
  global.getTestResults = function () {
    return {
      total: Tests.total,
      passed: Tests.passed,
      failed: Tests.failed,
      failures: Tests.failures,
    };
  };

  /**
   * Reset test stats
   */
  global.resetTests = function () {
    Tests.total = 0;
    Tests.passed = 0;
    Tests.failed = 0;
    Tests.failures = [];
  };

  /**
   * Print test summary
   */
  global.printTestSummary = async function () {
    await testQueue;
    console.log('\n' + '='.repeat(50));
    console.log(`Tests: ${Tests.total} | Passed: ${Tests.passed} | Failed: ${Tests.failed}`);
    console.log('='.repeat(50));
    if (Tests.failed > 0) {
      console.log('\n❌ Failures:');
      Tests.failures.forEach(f => console.log(`  ${f}`));
    }
  };

  // Mock DOM elements helper
  global.createMockElement = function (tagName, attributes) {
    const el = document.createElement(tagName);
    if (attributes) {
      Object.assign(el, attributes);
    }
    return el;
  };

  /**
   * Create a mock DOM tree
   * @param {string} html - HTML string
   * @returns {DocumentFragment} Fragment containing parsed HTML
   */
  global.createMockDOM = function (html) {
    const template = document.createElement('template');
    template.innerHTML = html;
    return template.content;
  };

  /**
   * Clear a container for testing
   * @param {Element} container - Element to clear
   */
  global.clearMockDOM = function (container) {
    while (container && container.firstChild) {
      container.removeChild(container.firstChild);
    }
  };

})(typeof window !== 'undefined' ? window : global);

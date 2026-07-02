/** Pure-logic tests only — no native modules are exercised. */
module.exports = {
  preset: 'jest-expo',
  testMatch: ['**/src/**/__tests__/**/*.test.ts'],
  clearMocks: true,
};

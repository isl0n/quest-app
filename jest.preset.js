const nxPreset = require('@nx/jest/preset').default;

module.exports = {
  ...nxPreset,
  collectCoverageFrom: [
    '<rootDir>/**/*.ts',
    '!<rootDir>/**/*.spec.ts',
    '!<rootDir>/**/*.test.ts',
    '!<rootDir>/**/*.d.ts',
    '!<rootDir>/**/test-setup.ts',
    '!<rootDir>/**/main.ts',
    '!<rootDir>/**/index.ts',
    '!<rootDir>/**/public-api.ts',
    '!<rootDir>/**/generated/**',
    '!<rootDir>/**/prisma-client/**',
    '!<rootDir>/**/jest.config.cts',
    '!<rootDir>/**/jest.unit.config.cts',
  ],
  coverageReporters: ['text', 'json-summary', 'html', 'lcov'],
};

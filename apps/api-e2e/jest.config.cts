const workspacePreset = require('../../jest.preset.js');
const { pathsToModuleNameMapper } = require('ts-jest');
const {
  compilerOptions: { paths },
} = require('../../tsconfig.base.json');

module.exports = {
  ...workspacePreset,
  displayName: 'api-e2e',
  rootDir: '../../',
  setupFilesAfterEnv: ['<rootDir>/apps/api-e2e/src/support/test-setup.ts'],
  testEnvironment: 'node',
  testMatch: ['<rootDir>/apps/api-e2e/src/api/**/*.spec.ts'],
  transform: {
    '^.+\\.[tj]s$': [
      'ts-jest',
      {
        tsconfig: '<rootDir>/apps/api-e2e/tsconfig.spec.json',
      },
    ],
  },
  moduleNameMapper: pathsToModuleNameMapper(paths, {
    prefix: '<rootDir>/',
  }),
  moduleFileExtensions: ['ts', 'js', 'html'],
  coverageDirectory: '<rootDir>/coverage/api-e2e',
  collectCoverageFrom: [
    '<rootDir>/apps/api/src/**/*.ts',
    '<rootDir>/libs/api/**/*.ts',
    '<rootDir>/libs/shared/env/**/*.ts',
    '!<rootDir>/apps/api/src/**/*.spec.ts',
    '!<rootDir>/libs/api/**/*.spec.ts',
    '!<rootDir>/libs/shared/env/**/*.spec.ts',
    '!<rootDir>/apps/api/src/**/*.d.ts',
    '!<rootDir>/libs/api/**/*.d.ts',
    '!<rootDir>/libs/shared/env/**/*.d.ts',
    '!<rootDir>/apps/api/src/**/main.ts',
    '!<rootDir>/apps/api/src/**/index.ts',
    '!<rootDir>/libs/api/**/index.ts',
    '!<rootDir>/libs/api/**/public-api.ts',
    '!<rootDir>/libs/api/**/generated/**',
    '!<rootDir>/libs/api/**/prisma-client/**',
  ],
};

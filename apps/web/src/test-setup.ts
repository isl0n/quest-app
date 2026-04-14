import '@angular/compiler';

import { getTestBed, ɵgetCleanupHook as getCleanupHook } from '@angular/core/testing';
import {
  BrowserTestingModule,
  platformBrowserTesting,
} from '@angular/platform-browser/testing';
import { afterEach, beforeEach } from 'vitest';

declare global {
  var __questAppAngularTestBedInitialized__: boolean | undefined;
}

beforeEach(getCleanupHook(false));
afterEach(getCleanupHook(true));

if (!globalThis.__questAppAngularTestBedInitialized__) {
  getTestBed().initTestEnvironment(
    BrowserTestingModule,
    platformBrowserTesting(),
    {
      errorOnUnknownElements: true,
      errorOnUnknownProperties: true,
    }
  );
  globalThis.__questAppAngularTestBedInitialized__ = true;
}

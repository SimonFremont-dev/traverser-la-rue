/**
 * Test Setup for Vitest
 * Configures MSW and global test utilities
 */

import '@testing-library/jest-dom';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeAll, afterAll } from 'vitest';
import { setupMSW, resetMockData } from './msw/handlers';

// Set up MSW
const worker = setupMSW();

// Start MSW before all tests
beforeAll(() => {
  worker.start({
    onUnhandledRequest: 'error', // Error on unhandled requests
  });
});

// Reset MSW handlers and mock data after each test
afterEach(() => {
  cleanup();
  resetMockData();
  worker.resetHandlers();
});

// Stop MSW after all tests
afterAll(() => {
  worker.stop();
});

// Global test utilities
// These can be used across all test files
declare global {
  namespace NodeJS {
    interface Global {
      // Add any global test utilities here
    }
  }
}

// Mock localStorage for testing
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string): string | null => store[key] || null,
    setItem: (key: string, value: string): void => {
      store[key] = value;
    },
    removeItem: (key: string): void => {
      delete store[key];
    },
    clear: (): void => {
      store = {};
    },
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

// Mock console methods to reduce noise in tests
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

beforeAll(() => {
  // Suppress console.error and console.warn during tests
  // unless explicitly testing for them
  console.error = jest.fn();
  console.warn = jest.fn();
});

afterAll(() => {
  console.error = originalConsoleError;
  console.warn = originalConsoleWarn;
});

// Export test utilities
export { worker, resetMockData, localStorageMock };

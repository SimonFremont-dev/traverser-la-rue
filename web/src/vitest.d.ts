/// <reference types="vitest" />
/// <reference types="vitest/globals" />

// Declare vi as global for test files
import { expect, vi } from 'vitest';

declare global {
  namespace NodeJS {
    interface Global {
      vi: typeof vi;
    }
  }
}

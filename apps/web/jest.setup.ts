import '@testing-library/jest-dom';
import { randomUUID } from 'crypto';

// Polyfill crypto.randomUUID for jsdom environment
if (!globalThis.crypto?.randomUUID) {
  Object.defineProperty(globalThis, 'crypto', {
    value: {
      ...globalThis.crypto,
      randomUUID,
    },
  });
}

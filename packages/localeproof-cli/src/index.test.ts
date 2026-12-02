import { describe, it, expect } from 'vitest';
import { CLI_VERSION } from './index.js';

describe('localeproof-cli', () => {
  it('exposes a version', () => {
    expect(CLI_VERSION).toBe('0.1.0');
  });
});

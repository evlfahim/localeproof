import { describe, it, expect } from 'vitest';
import { activate } from './extension.js';

describe('localeproof-vscode', () => {
  it('activates without throwing', () => {
    expect(() => activate()).not.toThrow();
  });
});

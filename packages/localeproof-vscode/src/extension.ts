import { CORE_VERSION } from 'localeproof-core';

export function activate(): void {
  // Scaffold: extension activates and exposes the core version.
  console.log(`LocaleProof extension activated (core ${CORE_VERSION})`);
}

export function deactivate(): void {}

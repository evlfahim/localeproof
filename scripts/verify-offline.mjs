// Offline verification: load the compiled VS Code extension with the vscode
// module stubbed (as in unit tests) and print the core version.
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(root, 'packages/localeproof-vscode/dist/extension.js'));
const mock = path.join(root, 'packages/localeproof-vscode/dist/__mocks__/vscode.js');
const Module = require('node:module');
const orig = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  if (request === 'vscode') return mock;
  return orig.call(this, request, ...rest);
};
const m = require(path.join(root, 'packages/localeproof-vscode/dist/extension.js'));
console.log('extension loaded, core version:', m.CORE_VERSION);

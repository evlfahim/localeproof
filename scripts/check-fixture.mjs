import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fixture = path.join(root, 'fixtures', 'sample-project');
const cli = path.join(root, 'packages', 'localeproof-cli', 'dist', 'cli.js');
const out = execFileSync(process.execPath, [cli, 'report', '-d', fixture], { encoding: 'utf8' });
const normalized = out.replace(fixture, '<root>');
const expected = fs.readFileSync(path.join(fixture, 'expected-report.md'), 'utf8');
if (normalized.trim() !== expected.trim()) {
  console.error('Fixture report mismatch.\n--- actual ---\n' + normalized + '\n--- expected ---\n' + expected);
  process.exit(1);
}
console.log('Fixture report matches expected-report.md');

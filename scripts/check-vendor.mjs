import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// katex.mjs matches the official katex@0.18.7 tarball dist/katex.mjs
// (sha256 cc567bec51ade0dcfb0aac1bd8561fa293928386f221ad82d758d7b3643dafd5).
// katex.woff2.css is the PR's generated stylesheet with the 20 official fonts inlined.
const EXPECTED = new Map([
  ['vendor/katex/katex.mjs', 'cc567bec51ade0dcfb0aac1bd8561fa293928386f221ad82d758d7b3643dafd5'],
  ['vendor/katex/katex.woff2.css', '57bc4a5ae8057ced390286a4a1bdbd8dfb27944f34a22c0f563f311505c029a7'],
]);

let failed = false;
for (const [relative, expected] of EXPECTED) {
  const path = fileURLToPath(new URL('../' + relative, import.meta.url));
  const actual = createHash('sha256').update(readFileSync(path)).digest('hex');
  if (actual !== expected) {
    failed = true;
    console.error('vendor checksum mismatch: ' + relative + '\n  expected ' + expected + '\n  actual   ' + actual);
  }
}
if (failed) process.exit(1);
console.log('vendor integrity ok (' + EXPECTED.size + ' files)');

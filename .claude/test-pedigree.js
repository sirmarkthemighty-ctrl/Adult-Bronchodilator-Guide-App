#!/usr/bin/env node
// Regression test for pedigree.html: opens the built page in headless Edge/Chrome with
// pedigree-src/tests/e2e.js added, and reads the results from the page. Exit code 1 on any failure.
//
// Usage:  node .claude/test-pedigree.js        (or: node .claude/build-pedigree.js --test)

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');

const ROOT = path.resolve(__dirname, '..');
const exe = [
  process.env.CHROME_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/opt/pw-browsers/chromium',
].find((p) => p && fs.existsSync(p));
if (!exe) { console.error('No Edge or Chrome found (set CHROME_PATH).'); process.exit(1); }

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ped-test-'));
try {
  const page = path.join(dir, 'page.html');
  const test = fs.readFileSync(path.join(ROOT, 'pedigree-src', 'tests', 'e2e.js'), 'utf8');
  const run = "window.addEventListener('load', async () => { let r; try { r = await window.__pedigreeTests(); } catch (e) { r = [['test run', false, e.stack]]; } const s = document.createElement('script'); s.type = 'text/plain'; s.id = 'results'; s.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(r)))); document.body.appendChild(s); });";
  const html = fs.readFileSync(path.join(ROOT, 'pedigree.html'), 'utf8').replace(/l\.href = '[^']+';/, '');
  fs.writeFileSync(page, html.replace(/<\/body>\s*<\/html>\s*$/, () => `<script>${test}\n${run}</script></body></html>`));
  const dom = execFileSync(exe, ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', `--user-data-dir=${path.join(dir, 'profile')}`, '--window-size=1280,900', '--virtual-time-budget=60000', '--dump-dom', pathToFileURL(page).href], { encoding: 'utf8', maxBuffer: 1e8, timeout: 120000, stdio: ['ignore', 'pipe', 'ignore'] });
  const m = /id="results">([^<]+)</.exec(dom);
  if (!m) throw new Error('The page gave no results.');
  const res = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
  res.forEach(([n, pass, detail]) => console.log(`${pass ? 'ok  ' : 'FAIL'} ${n}${detail ? ': ' + detail : ''}`));
  const bad = res.filter((r) => !r[1]).length;
  console.log(`${res.length - bad} passed, ${bad} failed`);
  process.exitCode = bad ? 1 : 0;
} finally {
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}

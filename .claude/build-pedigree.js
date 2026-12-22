#!/usr/bin/env node
// Builds pedigree.html from pedigree-src/ (model.js + app.jsx, styles.css, shell.html) into one offline file.
// Same tools and tool folder as build-bronchodilator.js; installed with npm on the first run.
//
// Usage:  node .claude/build-pedigree.js [--test]

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, execSync } = require('child_process');
process.env.BROWSERSLIST_IGNORE_OLD_DATA = '1';

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'pedigree-src');
const OUT = path.join(ROOT, 'pedigree.html');
const TOOLS = path.join(process.env.LOCALAPPDATA || os.homedir(), 'med-apps-build');
const DEPS = { tailwindcss: '3.4.17', '@babel/standalone': '7.26.4', react: '18.3.1', 'react-dom': '18.3.1', terser: '5.36.0' };
const mod = (...p) => path.join(TOOLS, 'node_modules', ...p);

(async () => {
  if (Object.keys(DEPS).some((d) => !fs.existsSync(mod(d, 'package.json')))) {
    fs.mkdirSync(TOOLS, { recursive: true });
    const pj = path.join(TOOLS, 'package.json');
    if (!fs.existsSync(pj)) fs.writeFileSync(pj, JSON.stringify({ name: 'med-apps-build', private: true }, null, 2));
    execSync(`npm install --no-audit --no-fund ${Object.entries(DEPS).map(([n, v]) => `${n}@${v}`).join(' ')}`, { cwd: TOOLS, stdio: 'inherit' });
  }
  const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');

  const tmp = path.join(os.tmpdir(), `pedigree-${process.pid}.css`);
  execFileSync(process.execPath, [mod('tailwindcss', 'lib', 'cli.js'), '-c', path.join(SRC, 'tailwind.config.js'), '-i', path.join(SRC, 'styles.css'), '-o', tmp, '--minify'], { stdio: 'ignore', env: process.env });
  const css = fs.readFileSync(tmp, 'utf8');
  fs.unlinkSync(tmp);

  const plain = require(mod('@babel', 'standalone')).transform(read('model.js') + '\n' + read('app.jsx'), { presets: ['react'], compact: false }).code;
  // Top-level names are kept: the tests call them
  const js = (await require(mod('terser')).minify(plain, { compress: { passes: 2 }, mangle: true, toplevel: false, format: { comments: false } })).code;
  if (/<\/script/i.test(js)) throw new Error('app code contains a literal </script');
  const vendor = ['react/umd/react.production.min.js', 'react-dom/umd/react-dom.production.min.js']
    .map((v) => `<script>\n${fs.readFileSync(mod(v), 'utf8').replace(/<\/script/gi, '<\\/script')}\n</script>`).join('\n');
  const html = read('shell.html').replace('<!--__VENDOR__-->', () => vendor).replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);
  fs.writeFileSync(OUT, html);
  console.log(`Built pedigree.html: ${(html.length / 1024).toFixed(0)} KB`);

  if (process.argv.includes('--test')) execFileSync(process.execPath, [path.join(__dirname, 'test-pedigree.js')], { stdio: 'inherit' });
})().catch((e) => { console.error('Build failed:', e.message); process.exitCode = 1; });

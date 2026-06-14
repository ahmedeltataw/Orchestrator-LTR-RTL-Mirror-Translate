const fs = require('fs');
const path = require('path');

const dist = path.resolve(__dirname, 'dist');
const htmlPath = path.join(dist, 'index.html');
const mainPath = path.join(dist, 'main.js');

if (!fs.existsSync(htmlPath)) {
  console.error('UI HTML not found at', htmlPath);
  process.exit(1);
}

const html = fs.readFileSync(htmlPath, 'utf8');
let main = fs.readFileSync(mainPath, 'utf8');

if (!main.includes('__UI_HTML__')) {
  console.error('Placeholder __UI_HTML__ not found in main.js');
  process.exit(1);
}

const escaped = html
  .replace(/\\/g, '\\\\')
  .replace(/"/g, '\\"')
  .replace(/\n/g, '\\n')
  .replace(/\r/g, '')
  .replace(/\$/g, '$$$$');

main = main.replace(/"__UI_HTML__"/, `"${escaped}"`);

fs.writeFileSync(mainPath, main, 'utf8');
console.log('✓ Inlined index.html into main.js');

const uiPath = path.join(dist, 'ui.html');
try { fs.renameSync(htmlPath, uiPath); console.log('✓ Renamed index.html → ui.html'); } catch {}

const assetsPath = path.join(dist, 'assets');
if (fs.existsSync(assetsPath)) {
  const files = fs.readdirSync(assetsPath);
  for (const f of files) fs.unlinkSync(path.join(assetsPath, f));
  fs.rmdirSync(assetsPath);
  console.log('✓ Cleaned up dist/assets/');
}

const mainSize = fs.statSync(mainPath).size;
console.log(`✓ main.js: ${(mainSize / 1024).toFixed(1)} KB`);

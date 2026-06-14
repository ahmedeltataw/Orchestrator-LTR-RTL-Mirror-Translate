const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const isWin = process.platform === 'win32';
const VITE = path.resolve(__dirname, 'node_modules', '.bin', isWin ? 'vite.cmd' : 'vite');

function loadDotenv() {
  const envFile = path.resolve(__dirname, '.env');
  if (!fs.existsSync(envFile)) return {};
  const env = {};
  for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  return env;
}

const dotenv = loadDotenv();

const run = (cmd, extraEnv) => {
  execSync(cmd, {
    env: { ...process.env, ...dotenv, ...extraEnv },
    stdio: 'inherit',
    shell: true,
  });
};

console.log('\n=== Building plugin (IIFE) ===');
run(`${VITE} build --mode plugin`, { BUILD_TARGET: 'plugin' });

console.log('\n=== Building UI (standalone HTML) ===');
run(`${VITE} build`, { BUILD_TARGET: 'ui' });

console.log('\n=== Post-processing ===');
require('./post-build.js');

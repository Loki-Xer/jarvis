// Auto-fixes native modules (sharp, sqlite3) on Termux/Android.
// Does nothing on other platforms.
const { execSync, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const platform = process.env.TERMUX_VERSION ? 'TERMUX' : process.platform;
const isAndroid = platform === 'TERMUX' || platform === 'android';

const root = path.join(__dirname, '..');

const installed = (m) => fs.existsSync(path.join(root, 'node_modules', m));

const loads = (m) =>
  spawnSync(process.execPath, ['-e', `require('${m}')`], {
    cwd: root,
    stdio: 'ignore',
  }).status === 0;

const sh = (cmd, env = {}) =>
  execSync(cmd, {
    stdio: 'inherit',
    cwd: root,
    env: { ...process.env, ...env },
  });

if (isAndroid) {
  try {
    // 1. sharp: use the WebAssembly build
    if (installed('sharp') && !loads('sharp')) {
      console.log('[fix] sharp -> WASM build');
      sh('npm install --cpu=wasm32 sharp @img/sharp-wasm32 --no-save --ignore-scripts --no-audit --no-fund');
      if (!loads('sharp')) throw new Error('sharp still fails to load');
    }

    // 2. sqlite3: build against Termux's system sqlite (light, fast)
    if (installed('sqlite3') && !loads('sqlite3')) {
      console.log('[fix] sqlite3 -> building');
      sh('pkg install -y python make clang binutils sqlite');

      const gypDir = path.join(os.homedir(), '.gyp');
      const gypFile = path.join(gypDir, 'include.gypi');

      if (!fs.existsSync(gypDir)) {
        fs.mkdirSync(gypDir, { recursive: true });
      }
      if (!fs.existsSync(gypFile)) {
        fs.writeFileSync(gypFile, "{'variables':{'android_ndk_path':''}}\n");
      }

      const prefix = '/data/data/com.termux/files/usr';
      const env = { JOBS: '1', npm_config_jobs: '1' };
      const flags = `--build-from-source --sqlite=${prefix} --ignore-scripts=false`;

      try {
        sh(`npm rebuild sqlite3 ${flags}`, env);
      } catch {
        sh(`npm install sqlite3 ${flags} --no-save --no-audit --no-fund`, env);
      }

      if (!loads('sqlite3')) throw new Error('sqlite3 still fails to load');
    }

    console.log('[fix] native modules OK');
  } catch (e) {
    console.error('[fix] FAILED:', e.message);
    process.exit(1); // stop here so pm2 doesn't crash-loop
  }
}

const { execSync, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const isAndroid =
  !!process.env.TERMUX_VERSION ||
  process.platform === 'android' ||
  fs.existsSync('/data/data/com.termux');

const root = path.join(__dirname, '..');
const prefix = '/data/data/com.termux/files/usr';

const installed = (m) => fs.existsSync(path.join(root, 'node_modules', m));
const has = (cmd) => spawnSync('sh', ['-c', `command -v ${cmd}`], { stdio: 'ignore' }).status === 0;
const loads = (m) =>
  spawnSync(process.execPath, ['-e', `require('${m}')`], { cwd: root, stdio: 'ignore' }).status === 0;
const sh = (cmd, env = {}) =>
  execSync(cmd, { stdio: 'inherit', cwd: root, env: { ...process.env, ...env } });

try {
  if (isAndroid) {
    const npmrc = path.join(root, '.npmrc');
    if (!fs.existsSync(npmrc)) {
      console.log('[setup] creating .npmrc');
      fs.writeFileSync(npmrc, 'build_from_source=true\nignore-scripts=true\naudit=false\nfund=false\n');
    }

    const needPkg =
      ['node', 'git', 'ffmpeg', 'python', 'make', 'clang', 'ar'].some((c) => !has(c)) ||
      !fs.existsSync(path.join(prefix, 'include', 'sqlite3.h'));
    if (needPkg) {
      console.log('[setup] installing system packages');
      sh('pkg update -y');
      sh('pkg install -y nodejs-lts git ffmpeg python binutils make clang sqlite');
    }

    if (spawnSync('python', ['-c', 'import setuptools'], { stdio: 'ignore' }).status !== 0) {
      console.log('[setup] pip setuptools');
      sh('pip install setuptools');
    }

    const gypDir = path.join(os.homedir(), '.gyp');
    const gypFile = path.join(gypDir, 'include.gypi');
    fs.mkdirSync(gypDir, { recursive: true });
    if (!fs.existsSync(gypFile)) {
      fs.writeFileSync(gypFile, "{'variables':{'android_ndk_path':''}}\n");
    }
    process.env.GYP_DEFINES = "android_ndk_path=''";
  }

  if (!fs.existsSync(path.join(root, 'node_modules'))) {
    console.log('[setup] npm install');
    sh(`npm install --no-audit --no-fund${isAndroid ? ' --ignore-scripts' : ''}`);
  }

  if (isAndroid) {
    if (installed('sharp') && !loads('sharp')) {
      console.log('[fix] sharp -> WASM build');
      sh('npm install --cpu=wasm32 sharp @img/sharp-wasm32 --no-save --ignore-scripts --no-audit --no-fund');
      if (!loads('sharp')) throw new Error('sharp still fails to load');
    }

    if (installed('sqlite3') && !loads('sqlite3')) {
      console.log('[fix] sqlite3 -> building');
      const env = { JOBS: '1', npm_config_jobs: '1' };
      const flags = `--build-from-source --sqlite=${prefix} --ignore-scripts=false`;
      try {
        sh(`npm rebuild sqlite3 ${flags}`, env);
      } catch {
        sh(`npm install sqlite3 ${flags} --no-save --no-audit --no-fund`, env);
      }
      if (!loads('sqlite3')) throw new Error('sqlite3 still fails to load');
    }
  }

  if (!has('pm2')) {
    console.log('[setup] installing pm2');
    sh('npm install -g pm2 --no-audit --no-fund');
  }

  console.log('[setup] OK');
} catch (e) {
  console.error('[setup] FAILED:', e.message);
  process.exit(1);
}

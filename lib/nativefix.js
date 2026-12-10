const { execSync, spawnSync, spawn } = require('child_process');
const readline = require('readline');
const fs = require('fs');
const os = require('os');
const path = require('path');

const root = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const entry = path.join(root, pkg.main || 'index.js');
const name = pkg.name || 'bot';

const { platform, arch } = process;
const isTermux = !!process.env.TERMUX_VERSION || !!process.env.TERMUX__PREFIX;
const prefix = process.env.TERMUX__PREFIX || path.resolve(path.dirname(process.execPath), '..');
const noPrebuilds = platform === 'android';

const installed = (m) => fs.existsSync(path.join(root, 'node_modules', m));
const has = (cmd) => spawnSync('sh', ['-c', `command -v ${cmd}`], { stdio: 'ignore' }).status === 0;
const loads = (m) =>
  spawnSync(process.execPath, ['-e', `require('${m}')`], { cwd: root, stdio: 'ignore' }).status === 0;
const sh = (cmd, env = {}) =>
  execSync(cmd, { stdio: 'inherit', cwd: root, env: { ...process.env, ...env } });

const sqliteHeaderDir = [prefix, '/usr', '/usr/local', '/opt/homebrew']
  .find((p) => fs.existsSync(path.join(p, 'include', 'sqlite3.h')));


try {
  if (noPrebuilds) {
    const npmrc = path.join(root, '.npmrc');
    if (!fs.existsSync(npmrc)) {
      fs.writeFileSync(npmrc, 'build_from_source=true\nignore-scripts=true\naudit=false\nfund=false\n');
    }
    const gypDir = path.join(os.homedir(), '.gyp');
    fs.mkdirSync(gypDir, { recursive: true });
    const gypFile = path.join(gypDir, 'include.gypi');
    if (!fs.existsSync(gypFile)) fs.writeFileSync(gypFile, "{'variables':{'android_ndk_path':''}}\n");
    process.env.GYP_DEFINES = "android_ndk_path=''";
  }

  const tools = ['git', 'ffmpeg', 'python3', 'make', 'ar'];
  const missing = tools.filter((c) => !has(c));
  if (!has('clang') && !has('gcc')) missing.push('compiler');
  if (missing.length || !sqliteHeaderDir) {
    if (isTermux) {
      sh('pkg update -y');
      sh('pkg install -y nodejs-lts git ffmpeg python binutils make clang sqlite');
    } else {
      console.warn(`[setup] missing: ${missing.join(', ') || 'sqlite3 headers'} — install them with your package manager`);
    }
  }

  if (!fs.existsSync(path.join(root, 'node_modules'))) {
    sh(`npm install --no-audit --no-fund${noPrebuilds ? ' --ignore-scripts' : ''}`);
  }

  if (installed('sharp') && !loads('sharp')) {
    console.log('[fix] sharp -> rebuild');
    try { sh('npm rebuild sharp --ignore-scripts=false'); } catch {}
    if (!loads('sharp')) {
      console.log('[fix] sharp -> WASM build');
      sh('npm install --cpu=wasm32 sharp @img/sharp-wasm32 --no-save --ignore-scripts --no-audit --no-fund');
    }
    if (!loads('sharp')) throw new Error('sharp still fails to load');
  }

  if (installed('sqlite3') && !loads('sqlite3')) {
    console.log('[fix] sqlite3 -> build from source');
    const env = { JOBS: '1', npm_config_jobs: '1' };
    const flags = `--build-from-source${sqliteHeaderDir ? ` --sqlite=${sqliteHeaderDir}` : ''} --ignore-scripts=false`;
    try { sh(`npm rebuild sqlite3 ${flags}`, env); }
    catch { sh(`npm install sqlite3 ${flags} --no-save --no-audit --no-fund`, env); }
    if (!loads('sqlite3')) throw new Error('sqlite3 still fails to load');
  }

  const localPm2 = path.join(root, 'node_modules', '.bin', 'pm2');
  const pm2 = fs.existsSync(localPm2) ? localPm2 : 'pm2';
  if (pm2 === 'pm2' && !has('pm2')) sh('npm install -g pm2 --no-audit --no-fund');

  if (process.env.pm_id !== undefined || require.main !== module) return;

  const running = String(spawnSync(pm2, ['pid', name]).stdout || '').trim();
  const isRunning = running !== '' && running !== '0';
  if (isRunning) spawnSync(pm2, ['restart', name, '--update-env'], { stdio: 'ignore', cwd: root });
  const args = isRunning ? ['logs', name] : ['start', entry, '--name', name, '--attach'];
  const hide = ['[pidusage]'];
  const child = spawn(pm2, args, {
    cwd: root,
    stdio: ['inherit', 'pipe', 'pipe'],
  });
  const filter = (stream, out) =>
    readline.createInterface({ input: stream }).on('line', (line) => {
      if (!hide.some((h) => line.includes(h))) out.write(line + '\n');
    });
  filter(child.stdout, process.stdout);
  filter(child.stderr, process.stderr);
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => child.kill(sig));
  child.on('exit', (code) => process.exit(code ?? 0));
} catch (e) {
  console.error('[setup] FAILED:', e.message);
  process.exit(1);
}

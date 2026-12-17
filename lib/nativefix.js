const { spawn } = require('child_process');
const fs = require('fs/promises');
const os = require('os');
const path = require('path');

const root = path.resolve(__dirname, '..');

const exists = (p) => fs.access(p).then(() => true, () => false);

const run = (cmd, args, options = {}) =>
  new Promise((resolve) => {
    const child = spawn(cmd, args, options);
    child.on('error', () => resolve(1));
    child.on('close', (code) => resolve(code));
  });

const sh = async (command, env = {}) => {
  const code = await run('sh', ['-c', command], {
    stdio: 'inherit',
    cwd: root,
    env: { ...process.env, ...env },
  });
  if (code !== 0) throw new Error(`Command failed: ${command}`);
};

const installed = (m) => exists(path.join(root, 'node_modules', m));

const has = async (cmd) =>
  (await run('sh', ['-c', `command -v ${cmd}`], { stdio: 'ignore' })) === 0;

const loads = async (m) =>
  (await run(process.execPath, ['-e', `require('${m}')`], { cwd: root, stdio: 'ignore' })) === 0;

// Creates the file only if it does not exist yet
const writeIfMissing = async (file, content) => {
  try {
    await fs.writeFile(file, content, { flag: 'wx' });
  } catch (e) {
    if (e.code !== 'EEXIST') throw e;
  }
};

// Removes the old build_from_source line from an existing .npmrc
const cleanNpmrc = async (file) => {
  if (!(await exists(file))) return;
  const text = await fs.readFile(file, 'utf8');
  const cleaned = text.replace(/^build_from_source=.*(\r?\n|$)/gm, '');
  if (cleaned !== text) await fs.writeFile(file, cleaned);
};

async function setup() {
  if (process.arch !== 'arm64') return;

  const isTermux = !!process.env.TERMUX_VERSION || !!process.env.TERMUX__PREFIX;
  const prefix = process.env.TERMUX__PREFIX || path.resolve(path.dirname(process.execPath), '..');

  try {
    const npmrc = path.join(root, '.npmrc');
    await writeIfMissing(npmrc, 'ignore-scripts=true\naudit=false\nfund=false\n');
    await cleanNpmrc(npmrc);

    const gypDir = path.join(os.homedir(), '.gyp');
    await fs.mkdir(gypDir, { recursive: true });
    await writeIfMissing(path.join(gypDir, 'include.gypi'), "{'variables':{'android_ndk_path':''}}\n");
    process.env.GYP_DEFINES = "android_ndk_path=''";

    const tools = ['git', 'ffmpeg', 'python3', 'make', 'ar', 'clang'];
    const found = await Promise.all(tools.map(has));
    const missing = tools.filter((_, i) => !found[i]);
    const hasSqliteHeader = await exists(path.join(prefix, 'include', 'sqlite3.h'));

    if (missing.length || !hasSqliteHeader) {
      if (isTermux) {
        await sh('pkg update -y');
        await sh('pkg install -y nodejs-lts git ffmpeg python binutils make clang sqlite');
      } else {
        console.warn(`[setup] missing: ${missing.join(', ') || 'sqlite3 headers'} — install them with your package manager`);
      }
    }

    if (!(await exists(path.join(root, 'node_modules')))) {
      await sh('npm install --no-audit --no-fund --ignore-scripts');
    }

    if (process.platform === 'android' && (await installed('node-datachannel')) && !(await loads('node-datachannel'))) {
      console.log('[fix] node-datachannel -> install android-arm64 binary');
      await sh('npm install node-datachannel@0.33.7 @node-datachannel/android-arm64@0.33.7 --ignore-scripts --no-audit --no-fund');
      if (!(await loads('node-datachannel'))) throw new Error('node-datachannel still fails to load');
      console.log('[fix] node-datachannel OK');
    }

    if ((await installed('sharp')) && !(await loads('sharp'))) {
      console.log('[fix] sharp -> rebuild');
      try {
        await sh('npm rebuild sharp --ignore-scripts=false');
      } catch {}

      if (!(await loads('sharp'))) {
        console.log('[fix] sharp -> WASM build');
        await sh('npm install --cpu=wasm32 sharp @img/sharp-wasm32 --no-save --ignore-scripts --no-audit --no-fund');
      }
      if (!(await loads('sharp'))) throw new Error('sharp still fails to load');
    }

    if ((await installed('sqlite3')) && !(await loads('sqlite3'))) {
      console.log('[fix] sqlite3 -> build from source (takes a few minutes)');
      const dir = path.join(root, 'node_modules', 'sqlite3');
      await sh(`cd "${dir}" && npx --yes node-gyp rebuild`, {
        JOBS: '1',
        GYP_DEFINES: `android_ndk_path='' sqlite='${prefix}'`,
      });
      if (!(await loads('sqlite3'))) throw new Error('sqlite3 still fails to load');
      console.log('[fix] sqlite3 OK');
    }

    if (!(await has('pm2')) && !(await installed('pm2'))) {
      await sh('npm install -g pm2 --no-audit --no-fund');
    }
  } catch (e) {
    console.error('[setup] FAILED:', e.message);
  }
}

module.exports = { setup };

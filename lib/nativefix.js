// Auto-fixes native modules (sharp, sqlite3) on Termux/Android.
// Does nothing on other platforms.
const { execSync, spawnSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

const platform = process.env.TERMUX_VERSION ? 'TERMUX' : process.platform
const isAndroid = platform === 'TERMUX' || platform === 'android'

const root = path.join(__dirname, '..')
const installed = (m) => fs.existsSync(path.join(root, 'node_modules', m))
const loads = (m) =>
  spawnSync(process.execPath, ['-e', `require('${m}')`], {
    cwd: root,
    stdio: 'ignore',
  }).status === 0
const sh = (cmd) => execSync(cmd, { stdio: 'inherit', cwd: root })

if (isAndroid) {
  try {
    // 1. sharp: use the WebAssembly build
    if (installed('sharp') && !loads('sharp')) {
      console.log('[fix] sharp -> WASM build')
      sh('npm install --cpu=wasm32 sharp @img/sharp-wasm32 --no-save --ignore-scripts --no-audit --no-fund')
      if (!loads('sharp')) throw new Error('sharp still fails to load')
    }

    // 2. sqlite3: compile it for Android
    if (installed('sqlite3') && !loads('sqlite3')) {
      console.log('[fix] sqlite3 -> building (takes a few minutes)')
      sh('pkg install -y python make clang binutils')

      const gypDir = path.join(os.homedir(), '.gyp')
      const gypFile = path.join(gypDir, 'include.gypi')

      if (!fs.existsSync(gypDir)) {
        fs.mkdirSync(gypDir, { recursive: true })
      }

      if (!fs.existsSync(gypFile)) {
        fs.writeFileSync(gypFile, "{'variables':{'android_ndk_path':''}}\n")
      }

      try {
        sh('npm rebuild sqlite3 --build-from-source --ignore-scripts=false')
      } catch {
        sh('npm install sqlite3 --build-from-source --ignore-scripts=false --no-save --no-audit --no-fund')
      }
      if (!loads('sqlite3')) throw new Error('sqlite3 still fails to load')
    }

    console.log('[fix] native modules OK')
  } catch (e) {
    console.error('[fix] FAILED:', e.message)
    process.exit(1) // stop here so pm2 doesn't crash-loop
  }
}

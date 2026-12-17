let mod = global.__VoIP || null;
let loading = null;

function load() {
  if (mod) return Promise.resolve(mod);
  if (!loading) {
    loading = import("./engine.mjs").then((m) => {
      mod = m;
      global.__VoIP = m;
      return m;
    }).catch((e) => {
      loading = null;
      throw e;
    });
  }
  return loading;
}

function getModule() {
  if (!mod) mod = global.__VoIP || null;
  if (!mod) throw new Error("VoIP has not been loaded yet. Call `await require('./lib/VoIP').load()` first.");
  return mod;
}

module.exports = new Proxy({}, {
  get(_, prop) {
    if (prop === "load") return load;
    if (prop === "__esModule") return false;
    if (prop === "then") return undefined;
    return getModule()[prop];
  },
  has(_, prop) { return prop === "load" || prop in getModule(); },
  ownKeys() { return ["load", ...Reflect.ownKeys(getModule())]; },
  getOwnPropertyDescriptor(_, prop) {
    const value = prop === "load" ? load : getModule()[prop];
    if (value === undefined) return undefined;
    return { enumerable: true, configurable: true, value };
  }
});

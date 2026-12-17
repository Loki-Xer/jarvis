const MEDIA_RE = /^\/(?:[^/]+\/)?(p|reel|reels|tv)\/([\w-]+)/;

const AGENTS = [
  "facebookexternalhit/1.1",
  "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
  "WhatsApp/2.23.20.0",
  "Twitterbot/1.0",
];

function toMedia(u) {
  const m = u?.pathname.match(MEDIA_RE);
  return m ? `https://www.instagram.com/${m[1]}/${m[2]}/` : null;
}

function safeURL(v, base = "https://www.instagram.com") {
  try { return new URL(v, base); } catch { return null; }
}

function fromHtml(html) {
  
  for (const tag of html.match(/<(?:meta|link)\b[^>]*>/gi) || []) {
    if (!/og:url|canonical/i.test(tag)) continue;
    const v = tag.match(/(?:content|href)=["']([^"']+)["']/i)?.[1];
    const found = v && toMedia(safeURL(v.replace(/&amp;/g, "&")));
    if (found) return found;
  }
  
  const m = html.match(/instagram\.com\\?\/(p|reel|reels|tv)\\?\/([\w-]+)/);
  return m ? `https://www.instagram.com/${m[1]}/${m[2]}/` : null;
}

async function tryAgent(shareUrl, ua) {
  let current = new URL(shareUrl);

  for (let i = 0; i < 10; i++) {
    const direct = toMedia(current);
    if (direct) return direct;

    if (current.pathname.startsWith("/accounts/login")) {
      const next = current.searchParams.get("next");
      if (!next) return null; // dead end, try another UA
      current = safeURL(decodeURIComponent(next));
      if (!current) return null;
      continue;
    }

    const res = await fetch(current.href, {
      redirect: "manual",
      headers: { "User-Agent": ua },
    });

    const loc = res.headers.get("location");
    if (loc) {
      current = new URL(loc, current);
      continue;
    }

    return fromHtml(await res.text());
  }
  return null;
}

async function resolveInstagramShare(shareUrl) {
  for (const ua of AGENTS) {
    try {
      const url = await tryAgent(shareUrl, ua);
      if (url) return url;
    } catch {}
  }
  throw new Error("Could not resolve share URL");
}



function isNeedResolve(input) {
  try {
    const u = new URL(input);
    return /(^|\.)instagram\.com$/.test(u.hostname) && /^\/share\/[\w-]+\/?$/.test(u.pathname);
  } catch {
    return false;
  }
}

module.exports = { resolveInstagramShare, isNeedResolve };

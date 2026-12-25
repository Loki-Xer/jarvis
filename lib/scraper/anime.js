const { gotScraping } = require("../got");

const NEKO_API = "https://api.nekosapi.com/v4/images/random";
const BLOCKED_TAGS = /loli|shota|child/i;

const isAllowed = (image) => {
  if (!image || image.rating !== "safe") return false;
  return !(image.tags || []).some((tag) => BLOCKED_TAGS.test(tag?.name || tag));
};

const anime = async (tags) => {
  const body = await gotScraping({
    url: NEKO_API,
    searchParams: { rating: "safe", tags, limit: 20 },
    timeout: { request: 20000 },
    retry: { limit: 2 },
  }).json();

  const list = Array.isArray(body) ? body : body?.value || body?.items || [];
  const images = list.filter((image) => isAllowed(image) && (image.url || image.image_url));
  if (!images.length) return null;

  const image = images[Math.floor(Math.random() * images.length)];
  return {
    id: image.id,
    url: image.url || image.image_url,
    artist: image.artist_name || image.artist?.name || null,
    source: image.source_url || image.source || null,
  };
};


module.exports = { anime };

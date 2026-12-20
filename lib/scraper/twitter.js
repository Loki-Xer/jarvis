const axios = require("axios");
const FormData = require("form-data");
const cheerio = require("cheerio");

function decodeToken(link) {
   try {
      const token = new URL(link).searchParams.get("token");
      return JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
   } catch {
      return {};
   }
}

// shared media id, same for a video and its thumbnail
const mediaKey = (src) =>
   (src.match(/(?:tweet_video|ext_tw_video|amplify_video)(?:_thumb)?\/([^\/.]+)/) || [])[1];

async function twitterDl(url) {
   try {
      const form = new FormData();
      form.append("q", url);
      form.append("lang", "en");
      form.append("cftoken", "");

      const { data: r } = await axios.post("https://savetwitter.net/api/ajaxSearch", form, {
         headers: {
            ...form.getHeaders(),
            "User-Agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Mobile Safari/537.36",
            Accept: "*/*",
            Origin: "https://savetwitter.net",
            Referer: "https://savetwitter.net/en4",
            "X-Requested-With": "XMLHttpRequest",
         },
         timeout: 20000,
      });

      if (r.status !== "ok" || r.msg) throw new Error(r.msg || "Request failed");

      const $ = cheerio.load(r.data);
      const links = new Set();
      $(".download-items__btn a, a.tw-button-dl, a[href*='snapcdn'], a[href*='twimg']").each((_, el) => {
         const href = $(el).attr("href");
         if (href && /^https?:/.test(href)) links.add(href);
      });

      const items = [...links].map((link) => {
         const src = decodeToken(link).url || "";
         return {
            link,
            key: mediaKey(src),
            isVideo: /\.mp4/i.test(src),
            isThumb: /_thumb\//i.test(src),
         };
      });

      const videos = items.filter((i) => i.isVideo);
      const thumbs = items.filter((i) => i.isThumb);
      const photos = items.filter((i) => !i.isVideo && !i.isThumb);

      const result = videos.map((v, idx) => {
         const t = thumbs.find((t) => t.key && t.key === v.key) || thumbs[idx];
         return { url: v.link, thumbnail: t ? t.link : null };
      });

      // photo tweets: the image is its own thumbnail
      for (const p of photos) result.push({ url: p.link, thumbnail: p.link });

      return result;
   } catch (e) {
      console.error("twitterDl:", e.response?.status, e.message);
      return [];
   }
}

module.exports = { twitterDl };

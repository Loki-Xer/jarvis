/*------------------------------------------------------------------------------------------------------------------------------------------------------


Copyright (C) 2023 Loki - Xer.
Licensed under the  GPL-3.0 License;
you may not use this file except in compliance with the License.
Jarvis - Loki-Xer 


------------------------------------------------------------------------------------------------------------------------------------------------------*/

const { System, isPrivate, config, toAudio, instaDL, aptoide, pinDl, spotifyMetaData, getPlaylistData, tiktokDl,teraboxDl, teraboxSave, spotifyAlbum, twitterDl } = require("../lib/");
const { extractUrlsFromText, sleep, getJson, isUrl, IronMan, getBuffer, resolveInstagramShare, isNeedResolve } = require('./client/');


System({
    pattern: "(tbox|terabox)",
    fromMe: isPrivate,
    type: "download",
    desc: "download terabox file"
}, async (msg, match) => {
    match = (await extractUrlsFromText(match || msg.reply_message.text || ""))[0];
    if (!match || !match.includes("tera")) return msg.reply("*Reply to Terabox url or provide a Terabox url*");
    const files = await teraboxDl(match).catch(e => e);
    if (files instanceof Error) return msg.reply(`*${files.message}*`);
    for (const item of files) {
        let file, stream;
        try {
            file = await teraboxSave(item);
            const mimetype = require('mime-types').lookup(file.filename) || 'application/octet-stream';
            let type = mimetype.split('/')[0];
            const playable = ['video/mp4', 'image/jpeg', 'image/png', 'audio/mpeg', 'audio/mp4', 'audio/ogg'];
            if (!playable.includes(mimetype) || file.size > 64 * 1024 * 1024) type = 'document';
            stream = require('fs').createReadStream(file.path);
            await msg.reply({ stream }, {
                mimetype,
                fileName: file.filename,
                ...(type !== 'audio' && { caption: file.filename })
            }, type);
        } catch (e) {
            await msg.reply(`*Failed: ${item.filename}*\n${e.message.slice(0, 200)}`);
        } finally {
            stream?.destroy();
            await file?.remove();
        }
    }
    return msg;
});


System({
  pattern: 'spotify',
  fromMe: isPrivate,
  type: 'download',
  desc: 'Downloads song from Spotify'
}, async (message, match, m) => {
  const link = (await extractUrlsFromText(match || message.reply_message?.text || ''))[0];
  if (!link || !link.includes('spotify.com/')) return await message.reply("Give a valid Spotify *Url*");
  const formatTime = (ms) => {
    if (!ms) return "0:00";
    const totalSec = Math.floor(ms / 1000);
    const mins = Math.floor(totalSec / 60);
    const secs = String(totalSec % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  };
  if (link.includes('/playlist/')) {
    const data = await getPlaylistData(link);
    if (!data || !data.tracks?.length) return await message.reply("*No tracks found in this Spotify playlist.*");
    const totalDurationMs = data.tracks.reduce((acc, t) => acc + (t.durationMs || 0), 0);
    const options = data.tracks.slice(0, 12).map((u) => {
      const duration = u.durationFormatted || formatTime(u.durationMs);
      const rawLabel = `*# Title :* ${u.title}\n*Author :* ${u.artist}\n*Duration :* ${duration}`;
      return {
        displayText: rawLabel.length > 98 ? `${rawLabel.slice(0, 94)}...` : rawLabel,
        id: `spotify ${u.spotifyUrl}`
      };
    });
    const pollHeader = [`*𝘚𝘱𝘰𝘵𝘪𝘧𝘺 𝘗𝘭𝘢𝘺𝘭𝘪𝘴𝘵*`, ``, `*▢ Title :* ${data.name}`, `*▢ Author :* ${data.owner}`, `*▢ Tracks :* ${data.totalTracksReturned}${data.totalTracksReturned > 12 ? " (Showing top 12)" : ""}`, `*▢ Duration :* ${data.totalDurationFormatted || formatTime(totalDurationMs)}`, data.description ? `*▢ Bio :* ${data.description}` : null, ``, `_Select a track below to download:_`].filter(line => line !== null).join("\n");
    return await message.send(
      pollHeader, {
        values: options,
        withPrefix: true,
        participates: [message.sender]
      }, "poll");
  } else if (link.includes('/album/')) {
    const album = await spotifyAlbum(link);
    if (!album || !album.tracks?.length) return await message.reply("*No tracks found in this Spotify album.*");
    const meta = (!album.title || !album.description) ? await spotifyMetaData(link).catch(() => null) : null;
    const title = album.title || meta?.title || "Unknown";
    const description = album.description || meta?.description;
    const totalDurationMs = album.tracks.reduce((acc, t) => acc + (t.duration || 0), 0);
    const options = album.tracks.slice(0, 12).map((u) => {
      const name = u.name.replace(/\s*\(From ".*?"\)/i, '');
      const rawLabel = `*# Title :* ${name}\n*Duration :* ${formatTime(u.duration)}`;
      return {
        displayText: rawLabel.length > 98 ? `${rawLabel.slice(0, 94)}...` : rawLabel,
        id: `spotify ${u.url}`
      };
    });
    const pollHeader = [`*𝘚𝘱𝘰𝘵𝘪𝘧𝘺 𝘈𝘭𝘣𝘶𝘮*`, ``, `*▢ Title :* ${title}`, `*▢ Tracks :* ${album.tracks.length}${album.tracks.length > 12 ? " (Showing top 12)" : ""}`, `*▢ Duration :* ${formatTime(totalDurationMs)}`, description ? `*▢ Bio :* ${description}` : null, ``, `_Select a track below to download:_`].filter(line => line !== null).join("\n");
    return await message.send(
      pollHeader, {
        values: options,
        withPrefix: true,
        participates: [message.sender]
      }, "poll");
  };
  const meta = await spotifyMetaData(link);
  let txt = `*_${meta.title}_*\n*_${meta.description}_*\n\n\n\`\`\`1.⬢\`\`\` *audio*\n\`\`\`2.⬢\`\`\` *video*\n\n_*Send a number as a reply to download*_`;
  return await message.reply({ url: meta.thumbnail }, 'image', { caption: txt });
});

System({
    pattern: "(ts|tg)",
    fromMe: isPrivate,
    type: "download",
    desc: "Download Sticker From Telegram"
}, async (message, match, client) => {
    match = match || message.reply_message.text;
    if (!match) return await message.reply("_Enter a tg sticker url_\nEg: https://t.me/addstickers/Vc_me_dance_pack_by_fStikBot");
    const packid = match.split("/addstickers/")[1];
    if (!packid) return await message.reply("_Invalid tg sticker url_");
    const { result } = await getJson(`https://api.telegram.org/bot${config.TGTOKEN}/getStickerSet?name=${encodeURIComponent(packid)}`);
    if (!result) return await message.reply("_Sticker set not found_");
    if (result.stickers.some(s => s.is_animated)) return await message.reply("_Animated (.tgs) stickers are not supported_");
    const [packname, author] = config.STICKER_PACKNAME.split(";");
    const total = result.stickers.length;
    await message.reply(`*Pack :* ${result.title}\n*Total stickers :* ${total}\n_Sending as sticker pack..._`);
    const items = await Promise.all(result.stickers.map(async (s) => {
		await sleep(1500);
        const f = await getJson(`https://api.telegram.org/bot${config.TGTOKEN}/getFile?file_id=${s.file_id}`);
        return {
            data: `https://api.telegram.org/file/bot${config.TGTOKEN}/${f.result.file_path}`,
            emojis: [s.emoji || "😀"],
            packname,
            author
        };
    }));
    const chunks = [];
    for (let i = 0; i < items.length; i += 60) chunks.push(items.slice(i, i + 60));
    for (let i = 0; i < chunks.length; i++) {
        await message.reply({
                name: chunks.length > 1 ? `${result.title} ${i + 1}` : result.title,
                publisher: author || "Jarvis",
                description: packname || result.title,
                stickers: chunks[i]
            }, 'stickerPack');
    }
    return await message.reply("Done 🤍");
});


System({
  pattern: '(apk|app)',
  fromMe: isPrivate,
  type: 'download',
  desc: 'Downloads and sends an app '
}, async (message, match, m) => {
	match = message.quoted ? message.reply_message.text : match;
	const isPackage = /^\w+(\.\w+)+$/.test(match);
	const result = isPackage ? [{ packageName: match }] : await aptoide.search(match, 12);
	if (!result.length) return await message.reply("_*No results found*_");
	if (result.length > 1) {
		const values = result.map((v, i) => ({ displayText: `*${i + 1}. ${v.name}*\n\n📦 ${v.packageName}\n\n${v.summary}`, id: `apk ${v.packageName}` }));
		return await message.send(`〔 *APP SEARCH* 〕\n\n🔎 *Query:* ${match}\n📦 *Found:* ${result.length} apps\n\n👇 _Select an app to get its APK_\n`, { values, onlyOnce: false, withPrefix: true, participates: [message.sender] }, "poll");
	};
	await message.send('*Downloading :* ' + result[0].packageName);
	const app = await aptoide.apk(result[0].packageName);
	return await message.reply({ url: app.apk }, { mimetype: 'application/vnd.android.package-archive', fileName: `${app.name}.apk`, caption: `*App Name:* ${app.name}\n*Package:* ${app.packageName}\n*Version:* ${app.versionName}`, quoted: message.data }, "document");
});

System({
    pattern: '(fb|facebook)',
    fromMe: isPrivate,
    channel: true,
    type: 'download',
    desc: 'Download Facebook video'
}, async (message, text) => {
    var match = (await extractUrlsFromText(text || message.reply_message?.text))[0];
    if (!match) return await message.reply("*Need a Facebook public media link*\n_Example: .fb_\n*NOTE: ONLY VIDEO LINK*");
    const { result } = await getJson(api + "download/facebook?url=" + match);
    if (!result || (!result.hd && !result.sd)) return await message.reply("Could not fetch video. Please check the link.");
    if (message.isChannel) return await message.sendFromUrl(result.sd, { quoted: message.data });
    await message.send("Choose Quality", { values: [{ displayText: "HD", id: `sendurl ${result.hd}` }, { displayText: "SD", id: `sendurl ${result.sd}` }], onlyOnce: true, withPrefix: true, participates: [message.sender] }, "poll");
});



System({
    pattern: 'pinterest',
    fromMe: isPrivate,
    channel: true,
    type: "download",
    desc: "pinterest downloader"
}, async (message, text, m) => {
    let match = (await extractUrlsFromText(text || message.reply_message?.text))[0];
    if (!match) return await message.reply('_Please provide a pinterest *url*_');
    if (!isUrl(match)) return await message.reply("_Please provide a valid pinterest *url*");
    if (!match.includes("pin.it")) return await message.reply("_Please provide a valid pinterest *url*");
    const result = await pinDl(match);
    return await message.sendFromUrl(result.url, { caption: "_*downloaded 🤍*_" });
});

System({
    pattern: 'insta',
    fromMe: isPrivate,
    channel: true,
    type: 'download',
    desc: 'instagram downloader',
}, async (message, match) => {
    let url = (await extractUrlsFromText(match || message.reply_message?.text))[0];
    if (!url) return await message.reply('Please provide an Instagram *url*'); 
    if (!isUrl(url)) return await message.reply("Please provide a valid Instagram *url*");
    if (!url.includes("instagram.com")) return await message.reply("*Please provide a valid Instagram url*");
	if (isNeedResolve(url)) url = await resolveInstagramShare(url);
    const result = await instaDL(url);
    if (!result || result.length === 0) return await message.reply("*Exᴀᴍᴘʟᴇ: .story username/link*");
    if(result.length === 1) return await message.sendFromUrl(result[0].url, { caption: "*done ♥️*", quoted: message });
    if (message.isChannel) {
      for (const media of result) {
        return await message.sendFromUrl(media.url, { quoted: message });
      }
      return await message.reply("*done ♥️*");
    };
    const options = result.map((u, index) => ({ displayText:`${index + 1}/${result.length}`, id: `sendurl ${u.url}` }));
    return await message.send("\n*Instagram downloader*\n", { values: options, withPrefix: true, participates: [message.sender] }, "poll");
});

System({
  pattern: "story",
  fromMe: isPrivate,
  type: "download",
  desc: "To download insta story",
}, async (message, match) => {
  match = match || message.reply_message.text;
  if (!isUrl(match)) {
    const { media: result } = await getJson(IronMan("ironman/ig/story?user=" + match));
    if (!result) return await message.reply("*Exᴀᴍᴘʟᴇ: .story username/link*");
    if(result.length === 1) return await message.sendFromUrl(result[0], { caption: "*done ♥️*", quoted: message });
    const options = result.map((u, index) => ({ displayText:`${index + 1}/${result.length}`, id: `sendurl ${u}` }));
    if(message.isGroup) return await message.send("\n*Story downloader*\n", { values: options, withPrefix: true, participates: [message.sender] }, "poll");
    for (const media of result) {
      await message.sendFromUrl(media, { quoted: message.data });
    }
    return await message.reply("*done ♥️*");
  };
  let url = (await extractUrlsFromText(match))[0];
  if (!url.includes("instagram.com")) return message.reply("_*Provide a valid Instagram story URL*_");
  if (isNeedResolve(url)) url = await resolveInstagramShare(url);
  const result = await instaDL(url);
  if (!result || result.length === 0) return await message.reply("*Exᴀᴍᴘʟᴇ: .story username/link*");
  if(result.length === 1) return await message.sendFromUrl(result[0].url, { caption: "*done ♥️*", quoted: message });
  const options = result.map((u, index) => ({ displayText:`${index + 1}/${result.length}`, id: `sendurl ${u.url}` }));
  return await message.send("\n*Story downloader*\n", { values: options, withPrefix: true, participates: [message.sender] }, "poll");
});

System ({
    pattern: 'gitdl',
    fromMe: isPrivate,
    desc: 'Repository Downloader',
    type: 'download',
}, async (message, match) => {
   match = match || message.reply_message.text;
   if (!isUrl(match)) return await message.reply("*_Need A GitHub Repository Url_*")
   let user = match.split("/")[3];
   let repo = match.split("/")[4];
   const msg = await message.send("_*Downloading 🪲*_", { quoted: message.data });
   await message.reply({ url: `https://api.github.com/repos/${user}/${repo}/zipball` }, { fileName: repo , mimetype: "application/zip" }, "document");
   return await msg.edit("_*downloaded 🍓*_");
});

System({
    pattern: '(twitter|twdl)',
    fromMe: isPrivate,
    type: 'download',
    desc: 'Download Twitter video',
    channel: true
}, async (message, match, m) => {
    match = message.quoted && message.reply_message.text ? message.reply_message.text : match;
    if (!match || !match.includes('x.com')) return await message.send("_Need a x(twitter) media url_");
    const url = (await extractUrlsFromText(match))[0];
	const result = await twitterDl(url);
	if (!result || result.length === 0) return await message.reply("*Exᴀᴍᴘʟᴇ: .story username/link*");
	if(result.length === 1) return await message.sendFromUrl(result[0].url, { caption: "*done ♥️*", quoted: message });
  if (message.isChannel) {
    for (const media of result) {
      return await message.sendFromUrl(media.url, { quoted: message });
    }
    return await message.reply("*done ♥️*");
  }
	const options = result.map((u, index) => ({ displayText:`${index + 1}/${result.length}`, id: `sendurl ${u.url}` }));
	return await message.send("\n*Twitter downloader*\n", { values: options, withPrefix: true, participates: [message.sender] }, "poll");
});

System({
    pattern: 'thread',
    fromMe: isPrivate,
    type: 'download',
    desc: 'Download threads media',
    channel: true
}, async (message, match) => {
    match = message.quoted && message.reply_message.text ? message.reply_message.text : match;
    if (!match || !match.includes('threads')) return await message.send("_Need a threads media url_");
    const encodedUrl = encodeURIComponent((await extractUrlsFromText(match.trim()))[0]);
    const media = await getJson(IronMan(`ironman/dl/threads?url=${encodedUrl}`));
    if (media.video) {
        for (const videoUrl of media.video) {
            return await message.reply({ url: videoUrl }, { caption: "*Download🤍*" }, "video");
        }
    }
    if (media.image) {
        for (const imageUrl of media.image) {
            return await message.reply({ url: imageUrl }, { caption: "*Download🤍*" }, "image");
        }
    }
    return message;
});

System({
	pattern: 'tiktok',
	fromMe: isPrivate,
	type: 'download',
	desc: 'Download TikTok video or image',
  channel: true
}, async (message, match, msg) => {
  match = (await extractUrlsFromText(match || message.reply_message.text))[0];
  if (!isUrl(match)) return message.reply("*Reply to TikTok URL or provide a TikTok URL*");
  if (!match || !match.includes("tiktok")) return message.reply("*Reply to TikTok URL or provide a TikTok URL*");
  const data = await tiktokDl(match);
  var vidd = data.data.find(item => item.type === 'nowatermark_hd');
  var ved = data.data.find(item => item.type === 'nowatermark');
  var pic = data.data.filter(item => item.type === 'photo');
  if (vidd || ved) {
    if (!message.isGroup) {
      if (vidd) {
        return await message.reply({ url: vidd.url }, { caption: "*_Downloaded_*", quoted: message.data }, "video");
      } else {
        return message.reply("*Video not available*");
      }
    } else {
      return await message.send("Choose quality", { values: [{ displayText: "HD", id: `sendurl ${vidd?.url}` }, { displayText: "SD", id: `sendurl ${ved?.url}` }].filter(Boolean), onlyOnce: 1, withPrefix: true, participates: [message.sender] }, "poll");
    }
  } else if (pic.length > 0) {
    for (var photo of pic) {
      return await message.reply({ url: photo.url }, { caption: "*_Downloaded!_*", quoted: message.data }, "image");
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  } else {
    return message.reply("*Couldn't find media*");
  }
});

System({
    pattern: 'sendurl',
    fromMe: isPrivate,
    type: 'download',
    channel: true,
    desc: 'Download url'
}, async (message, text) => {
    let match = await extractUrlsFromText(text);
    if (!match) return await message.reply("*need a url*");
    let data = { key: { fromMe: false, participant: "0@s.whatsapp.net", remoteJid: "status@broadcast", id: message.client.generateMessageId() }, message: { extendedTextMessage: { "text": "\n*Made With Love 🤍*" }}};
    for (const imageUrl of match) {
        if (imageUrl) await message.sendFromUrl(imageUrl, { caption: "*Done ✨*", quoted: data });
    }
    return message;
});

System({
    pattern: 'snap',
    fromMe: isPrivate,
    type: 'download',
    desc: 'snap downloader',
    channel: true
}, async (message, match) => {
    const url = (await extractUrlsFromText(match || message.reply_message.text))[0];
    if (!url) return await message.reply('Please provide an SnapChat *url*'); 
    if (!isUrl(url)) return await message.reply("Please provide a valid SnapChat *url*");
    if (!url.includes("snapchat.com")) return await message.reply("*Please provide a valid snapchat url*");
    const { result: data } = await getJson(api + "download/snapchat?url=" + url);
    if (!data || data.length === 0) return await message.reply("*No content found at the provided URL*");
    for (const imageUrl of data) {
        if (imageUrl) await message.sendFromUrl(imageUrl.url, { quoted: message.data });
    }
    return await message.reply("*Done ✨*");
});

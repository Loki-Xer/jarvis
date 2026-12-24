/*------------------------------------------------------------------------------------------------------------------------------------------------------


Copyright (C) 2023 Loki - Xer.
Licensed under the  GPL-3.0 License;
you may not use this file except in compliance with the License.
Jarvis - Loki-Xer 


------------------------------------------------------------------------------------------------------------------------------------------------------*/

const audioStore = new Map();
const fs = require('fs');
const ff = require('fluent-ffmpeg');
const { fromBuffer } = require('file-type');
const {
    config,
    System,
    isPrivate,
    toAudio,
    toVideo,
    sendUrl,
    webp2mp4,
    setData,
    getData,
    bgRemoval,
    translate,
    makeUrl,
    upscaleImage
} = require("../lib/");
const { 
    trim,
    getJson,
    IronMan,
    addAudio,
    postJson,
    removeBg,
    getBuffer,
    AddMp3Meta,
    isManglish, 
    isMalayalam, 
    malayalamToManglish,
    extractUrlsFromText
} = require("./client/"); 
const fancy = require('./client/fancy');
const file = './plugins/assets/black.jpg';


System({
    pattern: "mp3",
    fromMe: isPrivate,
    desc: "mp3 converter",
    type: "converter",
}, async (message, match) => {
    const types = ["videoMessage", "audioMessage", "documentMessage", "albumMessage"];
    if (!(types.includes(message.type) || (message.quoted && types.includes(message.reply_message.type)))) return await message.reply("_Reply to audio or video_");
    const list = message.quoted && message.reply_message.type === "albumMessage" ? (message.store.album.get(message.reply_message.id) || []) : [types.includes(message.type) ? message : message.reply_message];
    if (!list.length) return await message.reply("_Album media not found_");
    const [firstName, author, image] = config.AUDIO_DATA.split(";");
    for (const m of list) {
        const { buff, mime } = await message.client.save(m);
        if (!mime.startsWith('video/') && !mime.startsWith('audio/')) continue;
        const audioResult = await toAudio(buff);
        const aud = await AddMp3Meta(audioResult, await getBuffer(image), { title: firstName, body: author });
        await message.reply(aud, { mimetype: 'audio/mpeg' }, "audio");
    };
    return true;
});

System({
    pattern: "ptv",
    fromMe: isPrivate,
    channel: true,
    desc: "video into pvt converter",
    type: "converter",
}, async (message) => {
   const types = ["videoMessage", "documentMessage", "albumMessage"];
   if (!(types.includes(message.type) || (message.quoted && types.includes(message.reply_message.type)))) return message.reply("_*Reply to a video*_");
   const list = message.quoted && message.reply_message.type === "albumMessage" ? (message.store.album.get(message.reply_message.id) || []) : [types.includes(message.type) ? message : message.reply_message];
   if (!list.length) return await message.reply("_Album media not found_");
   for (const m of list) {
       const { buff, mime } = await message.client.save(m);
       if (!mime.startsWith('video/')) continue;
       await message.reply(buff, { ptv: true }, "video");
   };
   return true;
});

System({
    pattern: "wawe",
    fromMe: isPrivate,
    channel: true,
    desc: "audio into wave",
    type: "converter",
}, async (message) => {
   if (!message.quoted || !message.reply_message?.audio && !message.reply_message?.video) return await message.reply("_Reply to an audio/video_");
   let media = await toAudio(await message.reply_message.download(), "opus");
   return await message.send(media, { mimetype: 'audio/mpeg', ptt: true, quoted: message.data }, "audio");
});

System({
    pattern: "mp4",
    fromMe: isPrivate,
    desc: "Changes sticker to Video",
    type: "converter",
    channel: true,
}, async (message) => {
    if (!message.reply_message?.sticker) return await message.reply("_Reply to a sticker_");
    if (!message.reply_message.isAnimatedSticker) return await message.reply("_Reply to an animated sticker message_");
    const data = await message.store.loadMessage(message.jid, message.reply_message.id);
    const audio = data?.message?.audioStickerMessage?.message?.stickerMessage?.audioMessage || data?.message?.stickerMessage?.audioMessage;
    let buffer = await webp2mp4(await message.reply_message.download());
    if (audio) {
        const { buff } = await message.client.save({ message: { audioMessage: audio } });
        buffer = await addAudio(buffer, buff, 'video');
    };
    return await message.send(buffer, {}, "video");
});

System({
    pattern: 'black',
    fromMe: isPrivate,
    desc: 'make audio into black video',
    type: "converter",
    channel: true
}, async (message) => {
    if (!message.reply_message?.audio) return await message.send("_Reply to an audio message_");
    let audio = await message.reply_message.download();
    const out = await addAudio(file, audio, 'image');
    return await message.send(out, {}, "video");
});

System({
    pattern: "fancy",
    fromMe: isPrivate,
    desc: "converts text to fancy text",
    type: "converter",
    channel: true
 }, (async (message, match) => {    
    if (!match && !message.reply_message.message) return await message.reply('\n*Fancy text*\n\n*Example:*\n*reply to a text and : fancy 7*\n*or*\n*use : fancy hy 5*\n\n'+String.fromCharCode(8206).repeat(4001)+fancy.list('Text here',fancy));
    const id = match.match(/\d/g)?.join('')
     try {
        if (id === undefined && !message.quoted){
            return await message.reply(fancy.list(match, fancy));
        }
        return await message.reply(fancy.apply(fancy[parseInt(id)-1], message.reply_message.text || match.replace(id,'')))    
    } catch {
        return await message.reply('_*No such style :(*_')
     }
 }));

System({
    pattern: 'doc',
    desc: "convert media to document",
    type: 'converter',
    fromMe: isPrivate,
    channel: true
}, async (message, match) => {
    match = (match || "converted media").replace(/[^A-Za-z0-9]/g,'-');
    const types = ["imageMessage", "videoMessage", "audioMessage", "albumMessage"];
    if (!(message.image || message.video || (message.quoted && types.includes(message.reply_message.type)))) return message.send("_*Reply to a video/audio/image message!*_");
    const list = message.quoted && message.reply_message.type === "albumMessage" ? (message.store.album.get(message.reply_message.id) || []) : [(message.image || message.video) ? message : message.reply_message];
    if (!list.length) return await message.reply("_Album media not found_");
    for (const [i, m] of list.entries()) {
        const { buff } = await message.client.save(m);
        const { ext, mime } = await fromBuffer(buff);
        await message.reply(buff, { mimetype: mime, fileName: match + (list.length > 1 ? "-" + (i + 1) : "") + "." + ext }, "document");
    };
    return true;
});

System({
    pattern: "url",
    fromMe: isPrivate,
    desc: "make media into url",
    type: "converter",
    channel: true
}, async (message, match) => {
    const types = ["imageMessage", "videoMessage", "audioMessage", "stickerMessage", "albumMessage"];
    if (!(types.includes(message.type) || (message.quoted && types.includes(message.reply_message.type)))) return await message.reply('*Reply to image,video,audio,sticker*');
    return await sendUrl(message);
});

System({
    pattern: "rbg", 
    fromMe: isPrivate,
    desc: "To remove bg", 
    type: "converter",
    channel: true
}, async (message, match) => {
    if (match && match.includes("key")) {
      await setData(message.user.id, match.split(":")[1].trim(), "true", "removeBg");
      return message.reply("*Key added successfully. Now you can use rbg.*");
    }
    const types = ["imageMessage", "documentMessage", "albumMessage"];
    if (!(types.includes(message.type) || (message.quoted && types.includes(message.reply_message.type)))) return message.reply("*Reply to an image*");
    const db = await getData(message.user.id);
    const list = message.quoted && message.reply_message.type === "albumMessage" ? (message.store.album.get(message.reply_message.id) || []) : [types.includes(message.type) ? message : message.reply_message];
    if (!list.length) return await message.reply("_Album media not found_");
    for (const m of list) {
        const { buff, mime } = await message.client.save(m);
        if (!mime.startsWith('image/')) continue;
        let out;
        try { out = await bgRemoval(buff, mime); } catch { out = false; };
        if (!out) {
            if (!db?.removeBg) return message.reply(`*Free server is busy right now. Get an API key to use this command. Sign in to remove.bg and get an API key. After that, use* \n\n *${message.prefix} rbg key: _your API key_* \n\n Sign in here: https://www.remove.bg/dashboard#api-key`);
            const tmp = `./rbg_${Date.now()}.${mime.split('/')[1]}`;
            fs.writeFileSync(tmp, buff);
            out = await removeBg(tmp, db.removeBg.message);
            fs.unlinkSync(tmp);
            if (!out) { await message.reply("*Error in api key or can't upload to remove.bg*"); continue; };
        };
        await message.reply(out, {}, "image");
    };
    return true;
});

System({
    pattern: "trim",
    fromMe: isPrivate,
    desc: "to trim audio/video",
    type: "converter",
    channel: true,
}, async (message, text) => {
    const types = ["videoMessage", "audioMessage", "documentMessage", "albumMessage"];
    if (!(types.includes(message.type) || (message.quoted && types.includes(message.reply_message.type)))) return message.reply("*Reply to a video/audio e.g. _.trim 0:00,1:10*");
    if (!text) return message.reply("*Need query to trim e.g.: _.trim 0:00,1:10*");
    const parts = text.split(',').map(part => part.trim());
    const numberRegex = /^-?\d+(:\d+)?$/;
    const areValidNumbers = parts.every(part => numberRegex.test(part));
    if (!areValidNumbers) return message.reply("*Please check your format. The correct format is .trim 0:00,1:10*");
    const list = message.quoted && message.reply_message.type === "albumMessage" ? (message.store.album.get(message.reply_message.id) || []) : [types.includes(message.type) ? message : message.reply_message];
    if (!list.length) return await message.reply("_Album media not found_");
    for (const m of list) {
        const { buff, mime } = await message.client.save(m);
        if (mime.startsWith('video/')) {
            const output = await trim(buff, parts[0], parts[1]);
            if (!output) return message.reply("*Please check your format. The correct format is .trim 0:00,1:10*"); 
            await message.reply(output, {}, "video");
        } else if (mime.startsWith('audio/')) {
            const out = await addAudio(file, buff, 'image');
            const output = await trim(out, parts[0], parts[1]);
            if (!output) return message.reply("*Please check your format. The correct format is .trim 0:00,1:10*");
            await message.reply(output, { mimetype: "audio/mp4" }, "audio");
        };
    };
    return true;
});

System({
  pattern: "trt",
  fromMe: isPrivate,
  desc: "change language",
  type: "converter",
  channel: true
}, async (message, match) => {
    if(message.quoted && message.reply_message?.text) match = match ? message.reply_message.text + ";" + match : message.reply_message.text;
    if (!match) return await message.reply("_provide text to translate *eg: i am fine;ml*_");
    const idx = match.lastIndexOf(";");
    const isLang = idx != -1 && /^(manglish|[a-z]{2,3}(-[a-z]{2,4})?)$/i.test(match.slice(idx + 1).trim());
    const text = isLang ? [match.slice(0, idx).trim(), match.slice(idx + 1).trim()] : [match.trim()];
    const language = (text[1] || config.LANGUAGE || "en").trim();
    try {
        if (language.toLowerCase().includes("manglish")) {
            if(isManglish(text[0])) {
                return await message.reply("_Can't convert, it's already manglish_");
            } else if (isMalayalam(text[0])) {
                return await message.reply(malayalamToManglish(text[0]));
            } else {
                const result = await translate(text[0], "ml");
                return await message.reply(result ? malayalamToManglish(result) : "_failed to convert_");
            };
        };
        const result = await translate(text[0], language);
        return await message.reply(result || "_failed to translate_");
    } catch (e) {
        return await message.reply("_failed to translate_");
    };
});

System({
    pattern: "upscale", 
    fromMe: isPrivate,
    desc: "To upscale image", 
    type: "converter",
    channel: true
}, async (message, match) => {
    const types = ["imageMessage", "documentMessage", "albumMessage"];
    if (!(types.includes(message.type) || (message.quoted && types.includes(message.reply_message.type)))) return message.reply("*Reply to an image*");
    const list = message.quoted && message.reply_message.type === "albumMessage" ? (message.store.album.get(message.reply_message.id) || []) : [types.includes(message.type) ? message : message.reply_message];
    if (!list.length) return await message.reply("_Album media not found_");
    for (const m of list) {
        const { buff, mime } = await message.client.save(m);
        if (!mime.startsWith('image/')) continue;
        const msg = await message.reply("*Upscaled image it can take upto 3 minutes*");
        let out = await upscaleImage(buff);
        if (!out) { await msg.edit("*Error occurred while upscaling the image*"); continue; };
        await msg.edit("*Almost done*");
        await message.reply(out, {}, "image");
        await msg.edit("*Upscaled image*");
    };
    return true;
});


System({
    pattern: "mix",
    fromMe: isPrivate,
    desc: "mix video and audio",
    type: "converter",
    channel: true
}, async (message, match) => {
    const types = ["audioMessage", "videoMessage", "imageMessage", "documentMessage", "albumMessage"];
    if (!(types.includes(message.type) || (message.quoted && types.includes(message.reply_message.type)))) return await message.reply("*🎵 Add Audio:* Reply to an *audio* with this command, then send a *video or image* with this command as caption (or reply to one) to mix them. Reply to another audio to change it.");
    const list = message.quoted && message.reply_message.type === "albumMessage" ? (message.store.album.get(message.reply_message.id) || []) : [types.includes(message.type) ? message : message.reply_message];
    if (!list.length) return await message.reply("_Album media not found_");
    for (const m of list) {
        const { buff, mime } = await message.client.save(m);
        if (mime.startsWith('audio/')) {
            audioStore.set(message.user.id, buff);
            return await message.reply("✅ Audio saved. Now send a *video or image* with this command as caption, or reply to one.");
        };
        if (!mime.startsWith('video/') && !mime.startsWith('image/')) continue;
        const audio = audioStore.get(message.user.id);
        if (!Buffer.isBuffer(audio) || !audio.length) return await message.reply("⚠️ No audio saved. Reply to an *audio* with this command first.");
        const out = await addAudio(buff, audio, mime.startsWith('video/') ? 'video' : 'image');
        await message.send(out, {}, "video");
    };
    return true;
});

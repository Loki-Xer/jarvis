/*------------------------------------------------------------------------------------------------------------------------------------------------------


Copyright (C) 2023 Loki - Xer.
Licensed under the  GPL-3.0 License;
you may not use this file except in compliance with the License.
Jarvis - Loki-Xer 


------------------------------------------------------------------------------------------------------------------------------------------------------*/


const { cropToCircle, createRoundSticker, cropImage, AddMp3Meta, getBuffer } = require("./client/");
const { Image } = require("node-webpmux");
const { config, System, isPrivate, webpToPng, toAudio, webp2mp4 } = require("../lib/");
const stickerPackNameParts = config.STICKER_PACKNAME.split(";");

System({
    pattern: "sticker",
    fromMe: isPrivate,
    type: "converter",
    channel: true,
    desc: "Converts Photo or video to sticker",
}, async (message, match) => {
    const types = ["documentMessage", "imageMessage", "videoMessage", "albumMessage"];
    if (!(types.includes(message.type) || (message.quoted && types.includes(message.reply_message.type)))) return await message.reply("_Reply to document/photo/video_");
    const stickerPackName = (match || config.STICKER_PACKNAME).split(";");
    if (message.quoted && message.reply_message.type === "albumMessage") {
        const album = message.store.album.get(message.reply_message.id);
        if (!album?.length) return await message.reply("_Album media not found_");
        const stickers = [];
        for (const m of album) {
            const { buff, mime } = await message.client.save(m);
            if (!mime.startsWith('image/') && !mime.startsWith('video/')) continue;
            stickers.push({ data: buff, emojis: ["😀"], packname: stickerPackName[0], author: stickerPackName[1] });
        };
        if (!stickers.length) return await message.reply("_Album media not found_");
        const chunks = [];
        for (let i = 0; i < stickers.length; i += 60) chunks.push(stickers.slice(i, i + 60));
        for (let i = 0; i < chunks.length; i++) {
            await message.reply({ name: chunks.length > 1 ? `${stickerPackName[0]} ${i + 1}` : stickerPackName[0], publisher: stickerPackName[1], description: stickerPackName[2] || "ᴍᴀᴅᴇ ᴡɪᴛʜ ❤️", stickers: chunks[i] }, "stickerPack");
        };
        return true;
    };
    let media = types.includes(message.type) ? message : message.reply_message;
    let { buff, mime } = await message.client.save(media);
    if (!mime.startsWith('image/') && !mime.startsWith('video/')) return await message.reply('*Only images and videos are supported !*');  
    return await message.send(buff, { packname: stickerPackName[0], author: stickerPackName[1] }, "sticker");
});

System({
    pattern: "exif",
    fromMe: isPrivate,
    channel: true,
    desc: "get exif data",
    type: "converter",
}, async (message, match) => {
    if (!message.reply_message || !message.reply_message.sticker) return await message.reply("_Reply to sticker_");
    const img = new Image();
    await img.load(await message.reply_message.download());
    if (!img.exif) return await message.reply("_No sticker pack info found_");
    const str = img.exif.toString("utf8");
    const json = str.slice(str.indexOf("{"), str.lastIndexOf("}") + 1);
    let exif; try { exif = JSON.parse(json); } catch { return await message.reply("_Can't read this sticker's pack info_"); };
    return await message.reply(`*Sticker Pack ID -->* ${exif["sticker-pack-id"] || "N/A"}\n\n*Pack name -->* ${exif["sticker-pack-name"] || "N/A"}\n\n*Publisher Name -->* ${exif["sticker-pack-publisher"] || "N/A"}`);
});

System({
    pattern: "take",
    fromMe: isPrivate,
    desc: "Changes Exif data of stickers",
    type: "converter",
    channel: true
}, async (message, match) => {
   let data;
   if (message.quoted && message.reply_message.type === 'lottieStickerMessage') return message.reply('*Lottie sticker not support*');
   if (!message.quoted || !["stickerMessage", "stickerPackMessage", "audioMessage"].includes(message.reply_message.type)) return await message.reply("_Reply to a sticker, sticker pack or audio_");
   if (message.reply_message.sticker) {
       const stickerPackName = (match || config.STICKER_PACKNAME).split(";");
       const data = await message.store.loadMessage(message.jid, message.reply_message.id);
       const audio = data?.message?.audioStickerMessage?.message?.stickerMessage?.audioMessage || data?.message?.stickerMessage?.audioMessage;
       if (audio) {
           const { buff } = await message.client.save({ message: { audioMessage: audio } });
           return await message.send({ sticker: await message.reply_message.download(), audio: buff }, { packname: stickerPackName[0], author: stickerPackName[1] }, "audioSticker");
       };
       return await message.send(await message.reply_message.download(), { packname: stickerPackName[0], author: stickerPackName[1] }, "sticker");
   } else if (message.reply_message.audio) {
       const def = config.AUDIO_DATA.split(";"), input = (match || "").split(";");
       const [title, body, image] = [0, 1, 2].map(i => input[i] || def[i] || "");
       const audio = await toAudio(await message.reply_message.download());
       const cover = await getBuffer(image || "https://lokixer.onrender.com/file/ztjrxegwmzgdt.jpg");
       return await message.reply(await AddMp3Meta(audio, cover, { title, body }), { mimetype: "audio/mpeg" }, "audio");
   } else {
       const stickerPackName = (match || config.STICKER_PACKNAME).split(";");
       const pack = await message.client.downloadStickerPack(message.reply_message.msg);
       if (!pack?.stickers?.length) return await message.reply("_Failed to download the sticker pack_");
       const stickers = pack.stickers.map((s) => ({ data: s.buffer, emojis: s.emojis?.length ? s.emojis : ["😀"], packname: stickerPackName[0], author: stickerPackName[1] }));
       return await message.reply({ name: stickerPackName[0] || pack.pack.name, publisher: stickerPackName[1] || pack.pack.publisher, description: stickerPackName[2] || pack.pack.description, cover: stickerPackName[3] || pack.tray, stickers }, "stickerPack");
   };
   return message;
});

System({
    pattern: "photo",
    fromMe: isPrivate,
    desc: "Sticker to Image",
    type: "converter",
    channel: true
}, async (message) => {
   if (message.quoted && message.reply_message.type === 'lottieStickerMessage') return message.reply('*Lottie sticker not support*');
   if (!message.reply_message?.sticker) return await message.reply("_Reply to a sticker_");
   if (message.reply_message.isAnimatedSticker) return await message.reply("_Reply to a non-animated sticker message_");
   let buffer = await webpToPng(await message.reply_message.downloadAndSave());
   return await message.send(buffer, {}, "image");
});

System({
    pattern: "gif",
    fromMe: isPrivate,
    desc: "Changes sticker to Gif",
    type: "converter",
    channel: true
}, async (message) => {
   if (message.quoted && message.reply_message.type === 'lottieStickerMessage') return message.reply('*Lottie sticker not support*');
   if (!message.reply_message?.sticker) return await message.reply("_Reply to a sticker_");
   if (!message.reply_message.isAnimatedSticker) return await message.reply("_Reply to an animated sticker message_");
   const buffer = await webp2mp4(await message.reply_message.download());
   return await message.send(buffer, { gifPlayback: true }, "video");
});

System({
    pattern: "circle",
    fromMe: isPrivate,
    desc: "Make circle photo or sticker",
    type: "converter",
    channel: true
}, async (message) => {
    if (message.quoted && message.reply_message.type === 'lottieStickerMessage') return message.reply('*Lottie sticker not support*');
    const types = ["imageMessage", "documentMessage", "albumMessage"];
    if (!(types.includes(message.type) || (message.quoted && (types.includes(message.reply_message.type) || message.reply_message.sticker)))) return await message.reply("_*Reply to photo or sticker*_");
    if (message.reply_message?.isAnimatedSticker) return await message.reply("_Reply to a non-animated sticker message_");
    if (message.quoted && message.reply_message.sticker) {
        let media = await message.downloadMediaMessage(message.reply_message);
        return await message.send(await createRoundSticker(media), { packname: stickerPackNameParts[0], author: stickerPackNameParts[1] }, "sticker");
    };
    const list = message.quoted && message.reply_message.type === "albumMessage" ? (message.store.album.get(message.reply_message.id) || []) : [types.includes(message.type) ? message : message.reply_message];
    if (!list.length) return await message.reply("_Album media not found_");
    for (const m of list) {
        const { buff, mime } = await message.client.save(m);
        if (!mime.startsWith('image/')) continue;
        await message.send(await cropToCircle(buff), {}, 'image');
    };
    return true;
});

System({
    pattern: "crop",
    fromMe: isPrivate,
    desc: "crop image or sticker",
    type: "converter",
    channel: true
}, async (message) => {
    if (message.quoted && message.reply_message.type === 'lottieStickerMessage') return message.reply('*Lottie sticker not support*');
    const types = ["imageMessage", "documentMessage", "albumMessage"];
    if (!(types.includes(message.type) || (message.quoted && (types.includes(message.reply_message.type) || message.reply_message.sticker)))) return await message.reply("_*Reply to photo or sticker*_");
    if (message.reply_message?.isAnimatedSticker) return await message.reply("_Reply to a non-animated sticker message_");
    if (message.quoted && message.reply_message.sticker) return await message.send(await cropImage(await webpToPng(await message.reply_message.downloadAndSave())), { packname: stickerPackNameParts[0], author: stickerPackNameParts[1] }, "sticker");
    const list = message.quoted && message.reply_message.type === "albumMessage" ? (message.store.album.get(message.reply_message.id) || []) : [types.includes(message.type) ? message : message.reply_message];
    if (!list.length) return await message.reply("_Album media not found_");
    for (const m of list) {
        const { buff, mime } = await message.client.save(m);
        if (!mime.startsWith('image/')) continue;
        await message.send(await cropImage(buff), {}, 'image');
    };
    return true;
});


System({
    pattern: "asticker",
    fromMe: isPrivate,
    type: "converter",
    desc: "Converts video to audio sticker",
    channel: true
}, async (message, match) => {
    const types = ["videoMessage", "documentMessage", "albumMessage"];
    if (!(types.includes(message.type) || (message.quoted && types.includes(message.reply_message.type)))) return await message.reply("_Reply to a video to create a sticker from its audio_");
    const list = message.quoted && message.reply_message.type === "albumMessage" ? (message.store.album.get(message.reply_message.id) || []) : [types.includes(message.type) ? message : message.reply_message];
    if (!list.length) return await message.reply("_Album media not found_");
    for (const m of list) {
        const { buff, mime } = await message.client.save(m);
        if (!mime.startsWith('video/')) continue;
        let data = await toAudio(buff, "opus"); 
        await message.send({ sticker: buff, audio: data }, { packname: stickerPackNameParts[0], author: stickerPackNameParts[1] }, "audioSticker");
   };
   return true;
});

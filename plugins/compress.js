/*------------------------------------------------------------------------------------------------------------------------------------------------------


Copyright (C) 2023 Loki - Xer.
Licensed under the  GPL-3.0 License;
you may not use this file except in compliance with the License.
Jarvis - Loki-Xer 


------------------------------------------------------------------------------------------------------------------------------------------------------*/

const { System, isPrivate } = require("../lib/");
const { compress, getType } = require("./client/");

System({
    pattern: "compress",
    fromMe: isPrivate,
    channel: true,
    desc: "compress images, videos, pdf, zip, docx, json, css, js and more",
    type: "converter",
}, async (message, match) => {
    const quoted = message.quoted ? message.reply_message : null;
    if (quoted && (quoted.type === "albumMessage" || quoted.message?.albumMessage)) return await message.reply("_*Reply to one image or video, not the album*_");
    const target = (message.image || message.video || message.document) ? message : (quoted && (quoted.image || quoted.video || quoted.document)) ? quoted : null;
    if (!target) return await message.reply("_*Reply to an image, video or document*_");
    const mime = target.msg?.mimetype || "";
    const fileName = target.msg?.fileName || (target.image || target.video ? (target.image ? "image." : "video.") + (mime.split("/")[1] || (target.image ? "jpg" : "mp4")) : "");
    if (getType(fileName) === "unsupported") return await message.reply("_*Unsupported file format*_");
    const quality = parseInt(match) || 80;
    try {
        await message.reply("_*Compressing...*_");
        const media = await message.downloadMediaMessage(target.msg);
        const { buffer, type, fileName: name, mimetype, before, after, saved } = await compress(media, fileName, quality);
        const caption = `*Before:* ${before}\n*After:* ${after}\n*Saved:* ${saved}%`;
        const sameMime = type === "image" ? mimetype : (mime || mimetype);
        if (target.video) return await message.reply(buffer, { mimetype: sameMime, caption }, "video");
        return await message.reply(buffer, { mimetype: sameMime, fileName: name, caption }, "document");
    } catch (e) {
        return await message.reply("_*Failed to compress the file*_");
    }
});


const { System, isPrivate, teraboxDl, teraboxSave } = require("../lib/");
const fs = require("fs");
const mime = require("mime-types");
const playable = ["video/mp4", "image/jpeg", "image/png", "audio/mpeg", "audio/mp4", "audio/ogg"];

System({
    pattern: "(tbox|terabox)",
    fromMe: isPrivate,
    type: "download",
    desc: "Terabox downloader"
}, async (msg, match) => {
    match = (await require("./client/").extractUrlsFromText(
        match || msg.reply_message?.text || "" 
    ))[0];

    if (!match || !match.includes("tera")) return msg.reply("*Reply to a Terabox URL or provide one*");
    const files = await teraboxDl(match).catch(e => e);

    if (files instanceof Error) return msg.reply(`*${files.message}*`);
    
    for (const item of files) {
        let file, stream;
        try {
            file = await teraboxSave(item);
            const mimetype = mime.lookup(file.filename) || "application/octet-stream";
            let type = mimetype.split("/")[0];
            if (!playable.includes(mimetype) || file.size > 64 * 1024 * 1024) {
                type = "document";
            }
            stream = fs.createReadStream(file.path);
            await msg.reply({ stream }, {
                mimetype,
                fileName: file.filename,
                ...(type !== "audio" && { caption: file.filename })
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

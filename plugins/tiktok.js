
const { System, isPrivate, tiktokDl } = require("../lib/");
const { extractUrlsFromText, isUrl } = require("./client/");

System({
    pattern: "tiktok",
    fromMe: isPrivate,
    type: "download",
    desc: "TikTok video or image downloader",
    channel: true
}, async (message, match) => {
    match = (await extractUrlsFromText(
        match || message.reply_message?.text || ""
    ))[0];

    if (!match || !isUrl(match) || !match.includes("tiktok")) return message.reply("*Reply to a TikTok URL or provide one*");
    const data = await tiktokDl(match);
    if (!data?.data?.length) return message.reply("*Couldn't find media*");
    const hd = data.data.find(item => item.type === "nowatermark_hd");
    const sd = data.data.find(item => item.type === "nowatermark");
    const photos = data.data.filter(item => item.type === "photo");

    if (hd || sd) {
        if (!message.isGroup) {
            const video = hd || sd;
            return message.reply({ url: video.url }, { caption: "*Downloaded*", quoted: message.data }, "video");
        }

        return message.send("Choose quality", {
            values: [
                ...(hd ? [{ displayText: "HD", id: `sendurl ${hd.url}` }] : []),
                ...(sd ? [{ displayText: "SD", id: `sendurl ${sd.url}` }] : [])
            ],
            onlyOnce: true,
            withPrefix: true,
            participates: [message.sender]
        }, "poll");
    }

    if (photos.length) {
        for (const photo of photos) {
            await message.reply({ url: photo.url }, { caption: "*Downloaded!*", quoted: message.data }, "image");
        }
        return message;
    }

    return message.reply("*Couldn't find media*");
});

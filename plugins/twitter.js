
const { System, isPrivate, twitterDl } = require("../lib/");
const { extractUrlsFromText } = require("./client/");

System({
    pattern: "(twitter|twdl)",
    fromMe: isPrivate,
    type: "download",
    desc: "Twitter / X downloader",
    channel: true
}, async (message, match) => {
    match = message.quoted && message.reply_message?.text ? message.reply_message.text : match;
    const url = (await extractUrlsFromText(match || ""))[0];
    if (!url || !/(x\.com|twitter\.com)/i.test(url)) return message.reply("_Need a Twitter / X media URL_");
    
    const result = await twitterDl(url);
    if (!result?.length) return message.reply("*No media found*");
    if (result.length === 1 || message.isChannel) {
        for (const media of result) {
            await message.sendFromUrl(media.url, { caption: "*Done ♥️*", quoted: message });
        };
        return message;
    }

    const options = result.map((u, index) => ({
        displayText: `${index + 1}/${result.length}`,
        id: `sendurl ${u.url}`
    }));
    return message.send("\n*Twitter downloader*\n", {
        values: options,
        withPrefix: true,
        participates: [message.sender]
    }, "poll");
});

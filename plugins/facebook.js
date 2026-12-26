
const { System, isPrivate } = require("../lib/");
const { extractUrlsFromText, getJson } = require("./client/");

System({
    pattern: "(fb|facebook)",
    fromMe: isPrivate,
    channel: true,
    type: "download",
    desc: "Facebook video downloader"
}, async (message, text) => {
    const match = (await extractUrlsFromText(
        text || message.reply_message?.text || ""
    ))[0];
    if (!match) return message.reply("*Need a Facebook public media link*\n_Example: .fb_\n*NOTE: Only public videos*");
    const { result } = await getJson(api + "download/facebook?url=" + encodeURIComponent(match));
    if (!result || (!result.hd && !result.sd)) return message.reply("*Could not fetch video. Please check the link.*");
    if (message.isChannel) {
        return message.sendFromUrl(result.sd || result.hd, {
            quoted: message.data
        });
    }
    return message.send("Choose Quality", {
        values: [
            ...(result.hd ? [{ displayText: "HD", id: `sendurl ${result.hd}` }] : []),
            ...(result.sd ? [{ displayText: "SD", id: `sendurl ${result.sd}` }] : [])
        ],
        onlyOnce: true,
        withPrefix: true,
        participates: [message.sender]
    }, "poll");
});
